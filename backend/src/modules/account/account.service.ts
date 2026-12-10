import bcrypt from "bcryptjs";
import { prisma } from "../../config/prisma";
import { AppError } from "../../utils/AppError";
import { audit } from "../../utils/audit";
import { photoUrlFor, type ImageMime } from "../../utils/photo";
import type { StaffUpdate, StudentUpdate } from "./account.schema";

const iso = (d: Date) => d.toISOString().slice(0, 10);

// Dados que o aluno só altera com aprovação da equipe.
export const APPROVAL_FIELDS = ["name", "cpf", "birthDate"] as const;

export async function getProfile(userId: string) {
  const user = await prisma.user.findUniqueOrThrow({
    where: { id: userId },
    include: { student: true, photo: { select: { updatedAt: true } } },
  });
  const s = user.student;
  const requests = s
    ? await prisma.changeRequest.findMany({ where: { studentId: s.id }, orderBy: { requestedAt: "desc" }, take: 10 })
    : [];

  return {
    role: user.role,
    linked: user.role !== "ALUNO" || Boolean(s),
    loginEmail: user.email,
    photoUrl: photoUrlFor(user.id, user.photo),
    name: s ? s.fullName : user.name,
    email: s ? s.email : user.email,
    phone: s ? s.phone : user.phone,
    whatsapp: s ? s.whatsapp : user.whatsapp,
    cpf: s ? s.cpf : user.cpf,
    birthDate: s ? iso(s.birthDate) : null,
    needsApproval: s ? [...APPROVAL_FIELDS] : [],
    requests: requests.map((r) => ({
      id: r.id,
      field: r.field,
      oldValue: r.oldValue,
      newValue: r.newValue,
      status: r.status,
      requestedAt: r.requestedAt.toISOString(),
    })),
  };
}

export async function updateStaff(userId: string, input: StaffUpdate) {
  const before = await prisma.user.findUniqueOrThrow({ where: { id: userId } });

  if (input.email && input.email !== before.email) {
    if (!input.currentPassword || !(await bcrypt.compare(input.currentPassword, before.passwordHash))) {
      throw new AppError(400, "Para trocar o e-mail de login, informe a senha atual corretamente");
    }
    if (await prisma.user.findUnique({ where: { email: input.email } })) {
      throw new AppError(409, "Já existe um usuário com este e-mail");
    }
  }
  if (input.cpf && input.cpf !== before.cpf) {
    if (await prisma.user.findFirst({ where: { cpf: input.cpf, NOT: { id: userId } } })) {
      throw new AppError(409, "Este CPF já está cadastrado em outro usuário");
    }
  }

  const { currentPassword: _ignored, ...data } = input;
  const after = await prisma.user.update({ where: { id: userId }, data });

  const pick = (u: typeof before) => ({ name: u.name, email: u.email, phone: u.phone, whatsapp: u.whatsapp, cpf: u.cpf });
  await audit({ userId, action: "ACCOUNT_UPDATED", entity: "User", entityId: userId, before: pick(before), after: pick(after) });
  return { requested: [] as string[] };
}

export async function updateStudent(userId: string, input: StudentUpdate) {
  const user = await prisma.user.findUniqueOrThrow({ where: { id: userId }, include: { student: true } });
  const s = user.student;
  if (!s) throw new AppError(400, "Seu cadastro de aluno ainda não foi vinculado ao seu acesso. Fale com o professor.");

  // Alterações que precisam de aprovação.
  const candidates: { field: string; oldValue: string | null; newValue: string }[] = [];
  if (input.name !== undefined && input.name !== s.fullName) {
    candidates.push({ field: "fullName", oldValue: s.fullName, newValue: input.name });
  }
  if (input.cpf !== undefined && (input.cpf ?? "") !== (s.cpf ?? "")) {
    candidates.push({ field: "cpf", oldValue: s.cpf, newValue: input.cpf ?? "" });
  }
  if (input.birthDate !== undefined && iso(input.birthDate) !== iso(s.birthDate)) {
    candidates.push({ field: "birthDate", oldValue: iso(s.birthDate), newValue: iso(input.birthDate) });
  }

  for (const c of candidates) {
    const pending = await prisma.changeRequest.findFirst({ where: { studentId: s.id, field: c.field, status: "PENDENTE" } });
    if (pending) throw new AppError(409, "Já existe uma solicitação pendente para este dado. Cancele-a ou aguarde a análise.");
    if (c.field === "cpf" && c.newValue) {
      if (await prisma.student.findFirst({ where: { cpf: c.newValue, NOT: { id: s.id } } })) {
        throw new AppError(409, "Este CPF já está cadastrado em outro aluno");
      }
    }
  }

  // Alterações diretas (contato).
  const direct = {
    ...(input.phone !== undefined ? { phone: input.phone } : {}),
    ...(input.whatsapp !== undefined ? { whatsapp: input.whatsapp } : {}),
    ...(input.email !== undefined ? { email: input.email } : {}),
  };

  await prisma.$transaction(async (tx) => {
    if (Object.keys(direct).length > 0) await tx.student.update({ where: { id: s.id }, data: direct });
    for (const c of candidates) await tx.changeRequest.create({ data: { studentId: s.id, ...c } });
  });

  if (Object.keys(direct).length > 0) {
    await audit({
      userId,
      action: "ACCOUNT_UPDATED",
      entity: "Student",
      entityId: s.id,
      before: { phone: s.phone, whatsapp: s.whatsapp, email: s.email },
      after: direct,
    });
  }
  for (const c of candidates) {
    await audit({ userId, action: "CHANGE_REQUESTED", entity: "Student", entityId: s.id, before: { [c.field]: c.oldValue }, after: { [c.field]: c.newValue } });
  }
  return { requested: candidates.map((c) => c.field) };
}

// O aluno pode cancelar uma solicitação sua que ainda não foi analisada.
export async function cancelRequest(userId: string, requestId: string) {
  const req = await prisma.changeRequest.findUnique({ where: { id: requestId }, include: { student: { select: { userId: true } } } });
  if (!req || req.student.userId !== userId) throw new AppError(404, "Solicitação não encontrada");
  if (req.status !== "PENDENTE") throw new AppError(409, "Esta solicitação já foi analisada");
  await prisma.changeRequest.delete({ where: { id: requestId } });
  await audit({ userId, action: "CHANGE_REQUEST_CANCELED", entity: "ChangeRequest", entityId: requestId, before: { field: req.field, newValue: req.newValue } });
}

export async function savePhoto(userId: string, data: Buffer, mimeType: ImageMime) {
  const bytes = Uint8Array.from(data);
  await prisma.userPhoto.upsert({
    where: { userId },
    create: { userId, data: bytes, mimeType },
    update: { data: bytes, mimeType },
  });
}

export const removePhoto = (userId: string) => prisma.userPhoto.deleteMany({ where: { userId } });

export const getPhoto = (userId: string) => prisma.userPhoto.findUnique({ where: { userId } });
