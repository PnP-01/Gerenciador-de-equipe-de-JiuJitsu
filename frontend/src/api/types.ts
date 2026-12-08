export type Role = "ADMIN" | "PROFESSOR" | "ALUNO";

export const ROLE_LABEL: Record<Role, string> = {
  ADMIN: "Administrador",
  PROFESSOR: "Professor",
  ALUNO: "Aluno",
};

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  studentId: string | null;
}

export interface ManagedUser {
  id: string;
  name: string;
  email: string;
  role: Role;
  active: boolean;
  createdAt: string;
}
