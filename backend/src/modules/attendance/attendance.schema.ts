import { z } from "zod";

const BELTS = ["BRANCA", "CINZA", "AMARELA", "LARANJA", "VERDE", "AZUL", "ROXA", "MARROM", "PRETA"] as const;

const validIso = (s: string) => {
  const d = new Date(`${s}T00:00:00.000Z`);
  return !isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
};

// Data de um treino (corpo da requisição): vira Date puro (meia-noite UTC) e não pode ser futura.
const sessionDate = z
  .string({ required_error: "Informe a data", invalid_type_error: "Data inválida" })
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Data inválida")
  .refine(validIso, "Data inválida")
  .transform((s) => new Date(`${s}T00:00:00.000Z`))
  .refine((d) => d.getTime() <= Date.now(), "Não é possível registrar chamada em data futura");

// Data em filtros (query string): continua como texto AAAA-MM-DD.
const isoDay = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Data inválida").refine(validIso, "Data inválida");

const time = z
  .string({ required_error: "Informe o horário" })
  .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Horário inválido (use HH:MM)");

const emptyToNull = (v: unknown) => (typeof v === "string" && v.trim() === "" ? null : v);
const className = z.preprocess(emptyToNull, z.string().trim().max(60, "Use no máximo 60 caracteres").nullish());
const category = z.preprocess(emptyToNull, z.enum(["INFANTIL", "ADULTO"], { errorMap: () => ({ message: "Categoria inválida" }) }).nullish());

const record = z.object({
  studentId: z.string().min(1, "Aluno inválido"),
  status: z.enum(["PRESENTE", "FALTA"], { errorMap: () => ({ message: "Situação inválida" }) }),
});

const buildRecords = (min: number) =>
  z
    .array(record)
    .min(min, "Inclua ao menos um aluno na chamada")
    .max(500, "Muitos alunos em uma única chamada")
    .refine((arr) => new Set(arr.map((r) => r.studentId)).size === arr.length, "Há aluno repetido na chamada");

export const createSessionSchema = z.object({
  date: sessionDate,
  startTime: time,
  className,
  category,
  records: buildRecords(1),
});

export const updateSessionSchema = z.object({
  date: sessionDate.optional(),
  startTime: time.optional(),
  className,
  category,
  records: buildRecords(0).optional(),
});

const page = {
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
};

export const listSessionsQuery = z.object({
  from: isoDay.optional(),
  to: isoDay.optional(),
  className: z.string().trim().optional(),
  ...page,
});

export const historyQuery = z.object({ from: isoDay.optional(), to: isoDay.optional() });

export const reportQuery = z
  .object({
    from: isoDay,
    to: isoDay,
    belt: z.enum(BELTS).optional(),
    className: z.string().trim().optional(),
    search: z.string().trim().optional(),
  })
  .refine((q) => q.from <= q.to, { message: "A data inicial não pode ser depois da final", path: ["from"] });

export const rosterQuery = z.object({ category: z.enum(["INFANTIL", "ADULTO"]).optional() });

export type CreateSessionInput = z.infer<typeof createSessionSchema>;
export type UpdateSessionInput = z.infer<typeof updateSessionSchema>;
export type ListSessionsQuery = z.infer<typeof listSessionsQuery>;
export type HistoryQuery = z.infer<typeof historyQuery>;
export type ReportQuery = z.infer<typeof reportQuery>;
