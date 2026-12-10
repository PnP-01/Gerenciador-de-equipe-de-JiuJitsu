import type { NextFunction, Request, Response } from "express";
import { Prisma } from "@prisma/client";
import { ZodError } from "zod";
import { env } from "../config/env";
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
  if ((err as { type?: string } | null)?.type === "entity.too.large") {
    return res.status(413).json({ message: "Arquivo muito grande. Envie uma imagem de até 1 MB." });
  }
  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === "P2002") return res.status(409).json({ message: "Já existe um registro com esses dados" });
    if (err.code === "P2025") return res.status(404).json({ message: "Registro não encontrado" });
    if (err.code === "P2003") {
      return res.status(409).json({ message: "Este registro tem vínculos e não pode ser removido. Desative-o." });
    }
    // Tabela ou coluna que não existe: o código novo está rodando, mas a migração ainda não foi aplicada.
    if (err.code === "P2021" || err.code === "P2022") {
      console.error(err);
      return res.status(500).json({
        message: "O banco de dados está desatualizado. Pare o servidor, rode 'npx prisma migrate dev' na pasta backend e inicie de novo.",
      });
    }
  }
  // Em desenvolvimento: cliente do Prisma sem o modelo novo (faltou gerar após mudar o schema).
  if (env.NODE_ENV !== "production" && err instanceof TypeError && /reading '(upsert|findMany|findUnique|findFirst|create|update|delete|count)'/.test(err.message)) {
    console.error(err);
    return res.status(500).json({
      message: "O cliente do Prisma está desatualizado. Pare o servidor, rode 'npx prisma migrate dev' (ou 'npx prisma generate') na pasta backend e inicie de novo.",
    });
  }
  console.error(err);
  res.status(500).json({ message: "Erro interno do servidor" });
}
