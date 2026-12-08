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

export type Belt = "BRANCA" | "CINZA" | "AMARELA" | "LARANJA" | "VERDE" | "AZUL" | "ROXA" | "MARROM" | "PRETA";
export const BELT_LABEL: Record<Belt, string> = {
  BRANCA: "Branca",
  CINZA: "Cinza",
  AMARELA: "Amarela",
  LARANJA: "Laranja",
  VERDE: "Verde",
  AZUL: "Azul",
  ROXA: "Roxa",
  MARROM: "Marrom",
  PRETA: "Preta",
};

export type StudentStatus = "ATIVO" | "INATIVO" | "AFASTADO";
export const STATUS_LABEL: Record<StudentStatus, string> = {
  ATIVO: "Ativo",
  INATIVO: "Inativo",
  AFASTADO: "Afastado",
};

export interface Student {
  id: string;
  fullName: string;
  birthDate: string; // AAAA-MM-DD
  age: number;
  cpf: string | null; // somente dígitos
  phone: string | null;
  whatsapp: string | null;
  email: string | null;
  joinedAt: string;
  belt: Belt;
  degrees: number;
  lastGraduationAt: string | null;
  status: StudentStatus;
  notes?: string | null; // ausente para o próprio aluno
  hasAccess: boolean;
  accessEmail: string | null;
}

export interface StudentList {
  items: Student[];
  total: number;
  page: number;
  pageSize: number;
}
