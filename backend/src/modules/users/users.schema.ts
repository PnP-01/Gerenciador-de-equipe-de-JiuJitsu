import { z } from "zod";

const role = z.enum(["ADMIN", "PROFESSOR", "ALUNO"], { errorMap: () => ({ message: "Perfil inválido" }) });
const password = z.string().min(8, "A senha precisa ter ao menos 8 caracteres").max(72, "Senha muito longa");

export const createUserSchema = z.object({
  name: z.string().trim().min(2, "Informe o nome"),
  email: z.string().trim().toLowerCase().email("E-mail inválido"),
  password,
  role,
});

export const updateUserSchema = z.object({
  name: z.string().trim().min(2, "Informe o nome").optional(),
  email: z.string().trim().toLowerCase().email("E-mail inválido").optional(),
  password: password.optional(),
  role: role.optional(),
  active: z.boolean().optional(),
});
