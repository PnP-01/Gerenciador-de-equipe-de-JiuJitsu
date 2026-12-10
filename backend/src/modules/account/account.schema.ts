import { z } from "zod";
import { birthDate, cpf, email, text } from "../students/students.schema";

const phone = text(20);

// Administrador e professor: editam tudo direto.
export const staffUpdateSchema = z.object({
  name: z.string().trim().min(2, "Informe o nome").max(120, "Nome muito longo").optional(),
  email: z.string().trim().toLowerCase().email("E-mail inválido").optional(),
  phone,
  whatsapp: phone,
  cpf,
  currentPassword: z.string().optional(), // exigida só para trocar o e-mail de login
});

// Aluno: telefone, WhatsApp e e-mail de contato direto; nome, CPF e nascimento viram solicitação.
export const studentUpdateSchema = z.object({
  name: z.string().trim().min(3, "Informe o nome completo").max(120, "Nome muito longo").optional(),
  cpf,
  birthDate: birthDate.optional(),
  phone,
  whatsapp: phone,
  email,
});

export type StaffUpdate = z.infer<typeof staffUpdateSchema>;
export type StudentUpdate = z.infer<typeof studentUpdateSchema>;
