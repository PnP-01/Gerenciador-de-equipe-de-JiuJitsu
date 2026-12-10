import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import type { Role } from "@prisma/client";
import { env } from "../config/env";
import { prisma } from "../config/prisma";
import { AppError } from "../utils/AppError";
import { photoUrlFor } from "../utils/photo";

export const COOKIE_NAME = "token";

// Lê o token do cookie httpOnly e carrega o usuário atual do banco.
// Assim, desativar um usuário ou mudar seu perfil vale imediatamente.
// Com senha provisória, só as rotas de "/auth/me" e troca de senha são liberadas.
function build(allowPendingPasswordChange: boolean) {
  return async (req: Request, _res: Response, next: NextFunction) => {
    const token = req.cookies?.[COOKIE_NAME];
    if (!token) throw new AppError(401, "Faça login para continuar");

    let userId: string;
    try {
      userId = jwt.verify(token, env.JWT_SECRET).sub as string;
    } catch {
      throw new AppError(401, "Sessão expirada. Faça login novamente");
    }

    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: { student: { select: { id: true } }, photo: { select: { updatedAt: true } } },
    });
    if (!user || !user.active) throw new AppError(401, "Usuário inativo ou inexistente");
    if (user.mustChangePassword && !allowPendingPasswordChange) {
      throw new AppError(403, "Troque sua senha provisória para continuar");
    }

    req.user = {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      studentId: user.student?.id ?? null,
      mustChangePassword: user.mustChangePassword,
      photoUrl: photoUrlFor(user.id, user.photo),
    };
    next();
  };
}

export const authenticate = build(false);
export const authenticateAllowingPasswordChange = build(true);

export const authorize =
  (...roles: Role[]) =>
  (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user || !roles.includes(req.user.role)) {
      throw new AppError(403, "Você não tem permissão para esta ação");
    }
    next();
  };
