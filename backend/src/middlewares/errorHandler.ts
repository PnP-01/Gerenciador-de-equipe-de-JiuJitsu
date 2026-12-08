import type { NextFunction, Request, Response } from "express";
import { Prisma } from "@prisma/client";
import { ZodError } from "zod";
import { AppError } from "../utils/AppError";

export function notFound(_req: Request, res: Response) {
  res.status(404).json({ message: "Rota não encontrada" });
}

export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction) {
  if (err instanceof ZodError) {
    return res.status(400).json({
      message: "Dados inválidos",
      issues: err.issues.map((i) => ({ field: i.path.join("."), message: i.message })),
    });
  }
  if (err instanceof AppError) {
    return res.status(err.status).json({ message: err.message });
  }
  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === "P2002") return res.status(409).json({ message: "Já existe um registro com esses dados" });
    if (err.code === "P2025") return res.status(404).json({ message: "Registro não encontrado" });
    if (err.code === "P2003") {
      return res.status(409).json({ message: "Este registro tem vínculos e não pode ser removido. Desative-o." });
    }
  }
  console.error(err);
  res.status(500).json({ message: "Erro interno do servidor" });
}
