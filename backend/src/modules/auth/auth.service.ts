import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import type { Role } from "@prisma/client";
import { env } from "../../config/env";
import { prisma } from "../../config/prisma";
import { AppError } from "../../utils/AppError";
import { audit } from "../../utils/audit";
import { photoUrlFor } from "../../utils/photo";

export const TOKEN_TTL_SECONDS = 60 * 60 * 8;

// Hash descartável: mantém o tempo de resposta parecido quando o e-mail não existe.
const DUMMY_HASH = bcrypt.hashSync("senha-descartavel", 12);

export interface PublicUser {
  id: string;
  name: string;
  email: string;
  role: Role;
  studentId: string | null;
  mustChangePassword: boolean;
  photoUrl: string | null;
}

export async function login(email: string, password: string) {
  const user = await prisma.user.findUnique({
    where: { email },
    include: { student: { select: { id: true } }, photo: { select: { updatedAt: true } } },
  });
  const passwordOk = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_HASH);
  if (!user || !passwordOk || !user.active) throw new AppError(401, "E-mail ou senha incorretos");

  const token = jwt.sign({ role: user.role }, env.JWT_SECRET, {
    subject: user.id,
    expiresIn: TOKEN_TTL_SECONDS,
  });
  const publicUser: PublicUser = {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    studentId: user.student?.id ?? null,
    mustChangePassword: user.mustChangePassword,
    photoUrl: photoUrlFor(user.id, user.photo),
  };
  return { token, user: publicUser };
}

export async function changePassword(userId: string, currentPassword: string, newPassword: string) {
  const user = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
  if (!(await bcrypt.compare(currentPassword, user.passwordHash))) {
    throw new AppError(400, "A senha atual está incorreta");
  }
  if (newPassword === currentPassword) throw new AppError(400, "A nova senha precisa ser diferente da atual");
  await prisma.user.update({
    where: { id: userId },
    data: { passwordHash: await bcrypt.hash(newPassword, 12), mustChangePassword: false },
  });
  await audit({ userId, action: "PASSWORD_CHANGED", entity: "User", entityId: userId });
}
