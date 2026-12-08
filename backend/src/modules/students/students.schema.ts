import { z } from "zod";
import { isValidCpf } from "../../utils/cpf";

const BELTS = ["BRANCA", "CINZA", "AMARELA", "LARANJA", "VERDE", "AZUL", "ROXA", "MARROM", "PRETA"] as const;
const STATUSES = ["ATIVO", "INATIVO", "AFASTADO"] as const;

// Campo vazio do formulário vira null (apaga o valor). Campo ausente fica undefined (não altera).
const emptyToNull = (v: unknown) => (typeof v === "string" && v.trim() === "" ? null : v);

const text = (max: number) =>
  z.preprocess(emptyToNull, z.string().trim().max(max, `Use no máximo ${max} caracteres`).nullish());

const validIso = (s: string) => {
  const d = new Date(`${s}T00:00:00.000Z`);
  return !isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
};

const isoDate = z
  .string({ required_error: "Informe a data", invalid_type_error: "Data inválida" })
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Data inválida")
  .refine(validIso, "Data inválida")
  .transform((s) => new Date(`${s}T00:00:00.000Z`));

const birthDate = isoDate
  .refine((d) => d.getTime() <= Date.now(), "A data de nascimento não pode estar no futuro")
  .refine((d) => d.getUTCFullYear() >= 1900, "Data inválida");

const cpf = z.preprocess(
  emptyToNull,
  z
    .string()
    .nullish()
    .transform((v) => (v == null ? v : v.replace(/\D/g, "")))
    .refine((v) => v == null || isValidCpf(v), "CPF inválido"),
);

const email = z.preprocess(emptyToNull, z.string().trim().toLowerCase().email("E-mail inválido").nullish());

const shape = {
  fullName: z
    .string({ required_error: "Informe o nome completo" })
    .trim()
    .min(3, "Informe o nome completo")
    .max(120, "Nome muito longo"),
  birthDate,
  cpf,
  phone: text(20),
  whatsapp: text(20),
  email,
  joinedAt: isoDate,
  belt: z.enum(BELTS, { errorMap: () => ({ message: "Faixa inválida" }) }).optional(),
  degrees: z
    .number({ invalid_type_error: "Informe os graus" })
    .int("Informe um número inteiro")
    .min(0, "Mínimo de 0 graus")
    .max(4, "Máximo de 4 graus")
    .optional(),
  lastGraduationAt: z.preprocess(emptyToNull, isoDate.nullish()),
  status: z.enum(STATUSES, { errorMap: () => ({ message: "Situação inválida" }) }).optional(),
  notes: text(1000),
};

export const accessSchema = z.object({
  email: z.string({ required_error: "Informe o e-mail de acesso" }).trim().toLowerCase().email("E-mail de acesso inválido"),
  password: z
    .string({ required_error: "Informe a senha" })
    .min(8, "A senha precisa ter ao menos 8 caracteres")
    .max(72, "Senha muito longa"),
});

export const createStudentSchema = z.object({ ...shape, access: accessSchema.optional() });
export const updateStudentSchema = z.object(shape).partial();

export const listQuerySchema = z.object({
  search: z.string().trim().optional(),
  status: z.enum(STATUSES).optional(),
  belt: z.enum(BELTS).optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});

export type CreateStudentInput = z.infer<typeof createStudentSchema>;
export type UpdateStudentInput = z.infer<typeof updateStudentSchema>;
export type AccessInput = z.infer<typeof accessSchema>;
export type ListQuery = z.infer<typeof listQuerySchema>;
