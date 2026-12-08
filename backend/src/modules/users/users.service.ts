import bcrypt from "bcryptjs";
import type { Role } from "@prisma/client";
import { prisma } from "../../config/prisma";
import { AppError } from "../../utils/AppError";
import { audit } from "../../utils/audit";

const select = { id: true, name: true, email: true, role: true, active: true, createdAt: true } as const;

export const list = () => prisma.user.findMany({ select, orderBy: { name: "asc" } });

export async function create(actorId: string, input: { name: string; email: string; password: string; role: Role }) {
  const { password, ...rest } = input;
  const user = await prisma.user.create({
    data: { ...rest, passwordHash: await bcrypt.hash(password, 12) },
    select,
  });
  await audit({ userId: actorId, action: "USER_CREATED", entity: "User", entityId: user.id, after: user });
  return user;
}

export async function update(
  actorId: string,
  id: string,
  input: { name?: string; email?: string; password?: string; role?: Role; active?: boolean },
) {
  const before = await prisma.user.findUnique({ where: { id }, select });
  if (!before) throw new AppError(404, "Usuário não encontrado");

  if (id === actorId && ((input.role && input.role !== "ADMIN") || input.active === false)) {
    throw new AppError(400, "Você não pode remover seu próprio acesso de administrador");
  }

  const { password, ...rest } = input;
  const user = await prisma.user.update({
    where: { id },
    data: { ...rest, ...(password ? { passwordHash: await bcrypt.hash(password, 12) } : {}) },
    select,
  });
  await audit({
    userId: actorId,
    action: "USER_UPDATED",
    entity: "User",
    entityId: id,
    before,
    after: { ...user, ...(password ? { passwordChanged: true } : {}) },
  });
  return user;
}

export async function remove(actorId: string, id: string) {
  if (id === actorId) throw new AppError(400, "Você não pode excluir a própria conta");
  const before = await prisma.user.findUnique({ where: { id }, select });
  if (!before) throw new AppError(404, "Usuário não encontrado");
  await prisma.user.delete({ where: { id } });
  await audit({ userId: actorId, action: "USER_DELETED", entity: "User", entityId: id, before });
}
