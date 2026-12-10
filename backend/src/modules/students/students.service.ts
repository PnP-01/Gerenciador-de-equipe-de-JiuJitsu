import bcrypt from "bcryptjs";
import type { Prisma } from "@prisma/client";
import { prisma } from "../../config/prisma";
import { AppError } from "../../utils/AppError";
import { calcAge } from "../../utils/age";
import { audit } from "../../utils/audit";
import { photoUrlFor } from "../../utils/photo";
import type { AccessInput, CreateStudentInput, ListQuery, UpdateStudentInput } from "./students.schema";

const include = {
  user: { select: { email: true, role: true, photo: { select: { updatedAt: true } } } },
} satisfies Prisma.StudentInclude;
type StudentRow = Prisma.StudentGetPayload<{ include: typeof include }>;

const isoDate = (d: Date | null) => (d ? d.toISOString().slice(0, 10) : null);

// Formato enviado ao frontend. Datas puras viram "AAAA-MM-DD" (sem fuso).
// As observações são internas da equipe: o aluno não as recebe.
export function serialize(s: StudentRow, opts: { notes: boolean }) {
  return {
    id: s.id,
    fullName: s.fullName,
    birthDate: isoDate(s.birthDate),
    age: calcAge(s.birthDate),
    cpf: s.cpf,
    phone: s.phone,
    whatsapp: s.whatsapp,
    email: s.email,
    joinedAt: isoDate(s.joinedAt),
    belt: s.belt,
    degrees: s.degrees,
    beltStripe: s.beltStripe,
    lastGraduationAt: isoDate(s.lastGraduationAt),
    status: s.status,
    ...(opts.notes ? { notes: s.notes } : {}),
    hasAccess: s.userId !== null,
    accessEmail: s.user?.email ?? null,
    photoUrl: s.userId ? photoUrlFor(s.userId, s.user?.photo) : null,
  };
}

async function assertNoDuplicate(
  data: { fullName: string; birthDate: Date; cpf?: string | null },
  excludeId?: string,
) {
  const notSelf = excludeId ? { NOT: { id: excludeId } } : {};

  if (data.cpf) {
    const dup = await prisma.student.findFirst({ where: { cpf: data.cpf, ...notSelf } });
    if (dup) throw new AppError(409, `Já existe um aluno com este CPF: ${dup.fullName}`);
  }
  const dup = await prisma.student.findFirst({
    where: {
      fullName: { equals: data.fullName, mode: "insensitive" },
      birthDate: data.birthDate,
      ...notSelf,
    },
  });
  if (dup) throw new AppError(409, "Já existe um aluno com este nome e data de nascimento");
}

async function assertEmailFree(email: string) {
  if (await prisma.user.findUnique({ where: { email } })) {
    throw new AppError(409, "Já existe um usuário com este e-mail de acesso");
  }
}

export async function list(q: ListQuery) {
  const where: Prisma.StudentWhereInput = {
    ...(q.search ? { fullName: { contains: q.search, mode: "insensitive" } } : {}),
    ...(q.status ? { status: q.status } : {}),
    ...(q.belt ? { belt: q.belt } : {}),
  };
  const [total, rows] = await prisma.$transaction([
    prisma.student.count({ where }),
    prisma.student.findMany({
      where,
      include,
      orderBy: { fullName: "asc" },
      skip: (q.page - 1) * q.pageSize,
      take: q.pageSize,
    }),
  ]);
  return { items: rows.map((r) => serialize(r, { notes: false })), total, page: q.page, pageSize: q.pageSize };
}

export async function getById(id: string) {
  const row = await prisma.student.findUnique({ where: { id }, include });
  if (!row) throw new AppError(404, "Aluno não encontrado");
  return serialize(row, { notes: true });
}

// Perfil do próprio aluno logado: o id vem do token, nunca da URL.
export async function getMine(studentId: string | null) {
  if (!studentId) throw new AppError(404, "Seu cadastro de aluno ainda não foi vinculado ao seu acesso");
  const row = await prisma.student.findUnique({ where: { id: studentId }, include });
  if (!row) throw new AppError(404, "Cadastro de aluno não encontrado");
  return serialize(row, { notes: false });
}

export async function create(actorId: string, input: CreateStudentInput) {
  const { access, ...data } = input;
  await assertNoDuplicate(data);
  if (access) await assertEmailFree(access.email);

  const row = await prisma.$transaction(async (tx) => {
    const user = access
      ? await tx.user.create({
          data: {
            name: data.fullName,
            email: access.email,
            passwordHash: await bcrypt.hash(data.fullName, 12),
            role: "ALUNO",
            mustChangePassword: true,
          },
        })
      : null;
    const created = await tx.student.create({ data: { ...data, userId: user?.id }, include });
    // Todo aluno começa com um registro no histórico (faixa informada no cadastro).
    await tx.graduationHistory.create({
      data: {
        studentId: created.id,
        fromBelt: null,
        toBelt: created.belt,
        fromDegrees: 0,
        toDegrees: created.degrees,
        toStripe: created.beltStripe,
        date: created.lastGraduationAt ?? created.joinedAt,
        notes: "Faixa informada no cadastro do aluno",
        registeredById: actorId,
      },
    });
    return created;
  });

  const after = serialize(row, { notes: true });
  await audit({ userId: actorId, action: "STUDENT_CREATED", entity: "Student", entityId: row.id, after });
  return after;
}

export async function update(actorId: string, id: string, input: UpdateStudentInput) {
  const before = await prisma.student.findUnique({ where: { id }, include });
  if (!before) throw new AppError(404, "Aluno não encontrado");

  await assertNoDuplicate(
    {
      fullName: input.fullName ?? before.fullName,
      birthDate: input.birthDate ?? before.birthDate,
      cpf: input.cpf,
    },
    id,
  );

  const row = await prisma.student.update({ where: { id }, data: input, include });
  const after = serialize(row, { notes: true });
  await audit({
    userId: actorId,
    action: "STUDENT_UPDATED",
    entity: "Student",
    entityId: id,
    before: serialize(before, { notes: true }),
    after,
  });
  return after;
}

export async function createAccess(actorId: string, id: string, access: AccessInput) {
  const student = await prisma.student.findUnique({ where: { id } });
  if (!student) throw new AppError(404, "Aluno não encontrado");
  if (student.userId) throw new AppError(409, "Este aluno já possui acesso ao sistema");
  await assertEmailFree(access.email);

  const row = await prisma.$transaction(async (tx) => {
    const user = await tx.user.create({
      data: {
        name: student.fullName,
        email: access.email,
        passwordHash: await bcrypt.hash(student.fullName, 12),
        role: "ALUNO",
        mustChangePassword: true,
      },
    });
    return tx.student.update({ where: { id }, data: { userId: user.id }, include });
  });

  await audit({
    userId: actorId,
    action: "STUDENT_ACCESS_CREATED",
    entity: "Student",
    entityId: id,
    after: { accessEmail: access.email },
  });
  return serialize(row, { notes: true });
}

// Remove o aluno (e, por cascata, presenças, mensalidades e histórico) e o login de aluno vinculado.
export async function remove(actorId: string, id: string) {
  const row = await prisma.student.findUnique({ where: { id }, include });
  if (!row) throw new AppError(404, "Aluno não encontrado");

  await prisma.$transaction(async (tx) => {
    await tx.student.delete({ where: { id } });
    if (row.userId && row.user?.role === "ALUNO") await tx.user.delete({ where: { id: row.userId } });
  });
  await audit({
    userId: actorId,
    action: "STUDENT_DELETED",
    entity: "Student",
    entityId: id,
    before: serialize(row, { notes: true }),
  });
}
