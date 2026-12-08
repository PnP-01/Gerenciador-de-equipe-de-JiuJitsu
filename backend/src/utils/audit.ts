import type { Prisma } from "@prisma/client";
import { prisma } from "../config/prisma";

interface AuditParams {
  userId?: string | null;
  action: string;
  entity: string;
  entityId?: string;
  before?: unknown;
  after?: unknown;
}

// Registra quem fez o quê e quando. Nunca passe hashes de senha em before/after.
export async function audit(p: AuditParams) {
  await prisma.auditLog.create({
    data: {
      userId: p.userId ?? null,
      action: p.action,
      entity: p.entity,
      entityId: p.entityId,
      before: p.before as Prisma.InputJsonValue | undefined,
      after: p.after as Prisma.InputJsonValue | undefined,
    },
  });
}
