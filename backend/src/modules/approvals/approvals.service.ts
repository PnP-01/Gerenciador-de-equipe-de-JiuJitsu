import type { Prisma } from "@prisma/client";
import { prisma } from "../../config/prisma";
import { AppError } from "../../utils/AppError";
import { audit } from "../../utils/audit";
import { isValidCpf } from "../../utils/cpf";

export type StatusFilter = "PENDENTE" | "APROVADA" | "REJEITADA" | "TODAS";

export async function list(status: StatusFilter) {
  const rows = await prisma.changeRequest.findMany({
    where: status === "TODAS" ? {} : { status },
    orderBy: { requestedAt: "desc" },
    take: 200,
    include: { student: { select: { fullName: true } }, reviewedBy: { select: { name: true } } },
  });
  return rows.map((r) => ({
    id: r.id,
    studentId: r.studentId,
    studentName: r.student.fullName,
    field: r.field,
    oldValue: r.oldValue,
    newValue: r.newValue,
    status: r.status,
    requestedAt: r.requestedAt.toISOString(),
    reviewedBy: r.reviewedBy?.name ?? null,
    reviewedAt: r.reviewedAt?.toISOString() ?? null,
  }));
}

async function duplicateNameAndBirth(tx: Prisma.TransactionClient, id: string, fullName: string, birthDate: Date) {
  return tx.student.findFirst({
    where: { fullName: { equals: fullName, mode: "insensitive" }, birthDate, NOT: { id } },
  });
}

// Aplica o novo valor no cadastro do aluno, revalidando tudo (o cadastro pode ter mudado desde o pedido).
async function applyChange(tx: Prisma.TransactionClient, studentId: string, field: string, value: string) {
  const student = await tx.student.findUniqueOrThrow({ where: { id: studentId } });

  if (field === "fullName") {
    if (value.length < 3 || value.length > 120) throw new AppError(400, "Nome inválido");
    if (await duplicateNameAndBirth(tx, studentId, value, student.birthDate)) {
      throw new AppError(409, "Já existe um aluno com este nome e data de nascimento");
    }
    await tx.student.update({ where: { id: studentId }, data: { fullName: value } });
    if (student.userId) await tx.user.update({ where: { id: student.userId }, data: { name: value } });
    return;
  }
  if (field === "cpf") {
    if (value !== "") {
      if (!isValidCpf(value)) throw new AppError(400, "CPF inválido");
      if (await tx.student.findFirst({ where: { cpf: value, NOT: { id: studentId } } })) {
        throw new AppError(409, "Este CPF já está cadastrado em outro aluno");
      }
    }
    await tx.student.update({ where: { id: studentId }, data: { cpf: value === "" ? null : value } });
    return;
  }
  if (field === "birthDate") {
    const d = new Date(`${value}T00:00:00.000Z`);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== value || d.getTime() > Date.now()) {
      throw new AppError(400, "Data de nascimento inválida");
    }
    if (await duplicateNameAndBirth(tx, studentId, student.fullName, d)) {
      throw new AppError(409, "Já existe um aluno com este nome e data de nascimento");
    }
    await tx.student.update({ where: { id: studentId }, data: { birthDate: d } });
    return;
  }
  throw new AppError(400, "Tipo de alteração desconhecido");
}

export async function review(actorId: string, id: string, decision: "APROVADA" | "REJEITADA") {
  const req = await prisma.changeRequest.findUnique({ where: { id }, include: { student: { select: { fullName: true } } } });
  if (!req) throw new AppError(404, "Solicitação não encontrada");
  if (req.status !== "PENDENTE") throw new AppError(409, "Esta solicitação já foi analisada");

  await prisma.$transaction(async (tx) => {
    if (decision === "APROVADA") await applyChange(tx, req.studentId, req.field, req.newValue);
    await tx.changeRequest.update({
      where: { id },
      data: { status: decision, reviewedById: actorId, reviewedAt: new Date() },
    });
  });

  await audit({
    userId: actorId,
    action: decision === "APROVADA" ? "CHANGE_APPROVED" : "CHANGE_REJECTED",
    entity: "Student",
    entityId: req.studentId,
    before: { [req.field]: req.oldValue },
    after: { [req.field]: req.newValue, student: req.student.fullName },
  });
}
