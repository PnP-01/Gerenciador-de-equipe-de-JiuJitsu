import { z } from "zod";

const validIso = (s: string) => {
  const d = new Date(`${s}T00:00:00.000Z`);
  return !isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
};

export const monthSchema = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, "Mês inválido (use AAAA-MM)");

const money = z
  .number({ invalid_type_error: "Informe um valor" })
  .min(0, "O valor não pode ser negativo")
  .max(100000, "Valor muito alto")
  .refine((v) => Math.abs(v * 100 - Math.round(v * 100)) < 1e-6, "Use no máximo 2 casas decimais");

const emptyToNull = (v: unknown) => (typeof v === "string" && v.trim() === "" ? null : v);

export const settingsSchema = z.object({
  monthlyFee: money,
  dueDay: z
    .number({ invalid_type_error: "Informe o dia" })
    .int("Informe um número inteiro")
    .min(1, "O dia vai de 1 a 31")
    .max(31, "O dia vai de 1 a 31"),
});

export const markSchema = z.object({
  paid: z.boolean({ required_error: "Informe se a mensalidade foi paga", invalid_type_error: "Valor inválido" }),
  paidAt: z.preprocess(
    emptyToNull,
    z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Data inválida").refine(validIso, "Data inválida").nullish(),
  ),
  amount: money.optional(),
  notes: z.preprocess(emptyToNull, z.string().trim().max(300, "Use no máximo 300 caracteres").nullish()),
});

export type SettingsInput = z.infer<typeof settingsSchema>;
export type MarkInput = z.infer<typeof markSchema>;
