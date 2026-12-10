import { z } from "zod";
import { beltRuleError } from "../../utils/belts";

const BELTS = ["BRANCA", "CINZA", "AMARELA", "LARANJA", "VERDE", "AZUL", "ROXA", "MARROM", "PRETA"] as const;
const CATEGORIES = ["INFANTIL", "ADULTO"] as const;

const belt = z.enum(BELTS, { errorMap: () => ({ message: "Faixa inválida" }) });

const validIso = (s: string) => {
  const d = new Date(`${s}T00:00:00.000Z`);
  return !isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
};

const isoDate = z
  .string({ required_error: "Informe a data", invalid_type_error: "Data inválida" })
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Data inválida")
  .refine(validIso, "Data inválida")
  .transform((s) => new Date(`${s}T00:00:00.000Z`));

export const registerSchema = z.object({
  toBelt: belt,
  toDegrees: z
    .number({ invalid_type_error: "Informe os graus" })
    .int("Informe um número inteiro")
    .min(0, "Mínimo de 0 graus")
    .max(6, "Máximo de 6 graus"),
  toStripe: z.enum(["NENHUMA", "BRANCA", "PRETA"], { errorMap: () => ({ message: "Listra inválida" }) }).optional(),
  date: isoDate.refine((d) => d.getTime() <= Date.now(), "A data não pode estar no futuro"),
  notes: z.preprocess(
    (v) => (typeof v === "string" && v.trim() === "" ? null : v),
    z.string().trim().max(500, "Use no máximo 500 caracteres").nullish(),
  ),
}).superRefine((d, ctx) => {
  const err = beltRuleError(d.toBelt, d.toDegrees, d.toStripe ?? "NENHUMA");
  if (err) {
    const path = err.path === "degrees" ? "toDegrees" : "toStripe";
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: [path], message: err.message });
  }
});

export const criterionSchema = z.object({
  belt,
  category: z.enum(CATEGORIES, { errorMap: () => ({ message: "Categoria inválida" }) }),
  minAttendances: z.number({ invalid_type_error: "Informe um número" }).int().min(0, "Mínimo de 0").max(5000, "Valor muito alto"),
  minMonths: z.number({ invalid_type_error: "Informe um número" }).int().min(0, "Mínimo de 0").max(240, "Valor muito alto"),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type CriterionInput = z.infer<typeof criterionSchema>;
