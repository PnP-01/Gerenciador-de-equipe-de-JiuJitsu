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
  mustChangePassword: boolean;
  photoUrl: string | null;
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
  beltStripe: Stripe;
  lastGraduationAt: string | null;
  status: StudentStatus;
  notes?: string | null; // ausente para o próprio aluno
  hasAccess: boolean;
  accessEmail: string | null;
  photoUrl: string | null;
}

export interface StudentList {
  items: Student[];
  total: number;
  page: number;
  pageSize: number;
}

export type AgeCategory = "INFANTIL" | "ADULTO";
export const CATEGORY_LABEL: Record<AgeCategory, string> = { INFANTIL: "Infantil", ADULTO: "Adulto" };

export interface Progress {
  category: AgeCategory;
  since: string;
  criteriaConfigured: boolean;
  attendances: number;
  targetAttendances: number | null;
  missingAttendances: number | null;
  monthsInBelt: number;
  targetMonths: number | null;
  missingMonths: number | null;
  progress: number | null;
  eligible: boolean;
}

export interface HistoryEntry {
  id: string;
  date: string;
  fromBelt: Belt | null;
  toBelt: Belt;
  fromDegrees: number;
  toDegrees: number;
  fromStripe: Stripe;
  toStripe: Stripe;
  registeredBy: string;
  notes?: string | null;
}

export interface GraduationData {
  student: {
    id: string;
    fullName: string;
    age: number;
    belt: Belt;
    degrees: number;
    beltStripe: Stripe;
    joinedAt: string;
    lastGraduationAt: string | null;
  };
  progress: Progress;
  history: HistoryEntry[];
}

export interface OverviewItem {
  studentId: string;
  fullName: string;
  age: number;
  belt: Belt;
  degrees: number;
  beltStripe: Stripe;
  progress: Progress;
}

export interface Criterion {
  belt: Belt;
  category: AgeCategory;
  minAttendances: number;
  minMonths: number;
}

export type AttendanceStatus = "PRESENTE" | "FALTA";

export interface SessionSummary {
  id: string;
  date: string;
  startTime: string;
  className: string | null;
  category: AgeCategory | null;
  present: number;
  absent: number;
}

export interface SessionList {
  items: SessionSummary[];
  total: number;
  page: number;
  pageSize: number;
}

export interface SessionRecord {
  studentId: string;
  fullName: string;
  belt: Belt;
  degrees: number;
  beltStripe: Stripe;
  status: AttendanceStatus;
}

export interface SessionDetail {
  id: string;
  date: string;
  startTime: string;
  className: string | null;
  category: AgeCategory | null;
  records: SessionRecord[];
}

export interface RosterStudent {
  id: string;
  fullName: string;
  belt: Belt;
  degrees: number;
  beltStripe: Stripe;
  age: number;
  category: AgeCategory;
}

export interface StudentAttendanceData {
  student: { id: string; fullName: string };
  totals: { present: number; absent: number; total: number; rate: number | null };
  sinceGraduation: number;
  truncated: boolean;
  items: { id: string; date: string; startTime: string; className: string | null; status: AttendanceStatus }[];
}

export interface ReportData {
  totalSessions: number;
  items: {
    studentId: string;
    fullName: string;
    belt: Belt;
    degrees: number;
    beltStripe: Stripe;
    present: number;
    absent: number;
    rate: number | null;
  }[];
}

// Listra das faixas infantis coloridas (ex.: cinza com listra branca).
export type Stripe = "NENHUMA" | "BRANCA" | "PRETA";
export const STRIPE_LABEL: Record<Stripe, string> = {
  NENHUMA: "Sem listra",
  BRANCA: "Listra branca",
  PRETA: "Listra preta",
};
export const STRIPED_BELTS: Belt[] = ["CINZA", "AMARELA", "LARANJA", "VERDE"];

// A faixa preta vai até o 6º grau; as demais, até o 4º.
export const maxDegrees = (belt: Belt): number => (belt === "PRETA" ? 6 : 4);

export function beltLabel(belt: Belt, stripe?: Stripe): string {
  const suffix = stripe === "BRANCA" ? " com listra branca" : stripe === "PRETA" ? " com listra preta" : "";
  return `${BELT_LABEL[belt]}${suffix}`;
}

export type PaymentState = "PAGO" | "PENDENTE" | "ATRASADO";

export interface FinanceSettings {
  monthlyFee: number;
  dueDay: number;
}

export interface MonthItem {
  studentId: string;
  fullName: string;
  contact: string | null;
  paymentId: string | null;
  amount: number;
  dueDate: string;
  status: PaymentState;
  paidAt: string | null;
  notes: string | null;
}

export interface MonthSummary {
  students: number;
  paid: number;
  pending: number;
  overdue: number;
  expected: number;
  received: number;
  open: number;
  overdueAmount: number;
  rate: number | null;
}

export interface MonthData {
  month: string;
  settings: FinanceSettings;
  summary: MonthSummary;
  items: MonthItem[];
}

export interface StudentPaymentsData {
  student: { id: string; fullName: string };
  totals: { paid: number; pending: number; overdue: number; openAmount: number; overdueAmount: number };
  items: { month: string; amount: number; dueDate: string; status: PaymentState; paidAt: string | null; notes: string | null }[];
}

export type RequestStatus = "PENDENTE" | "APROVADA" | "REJEITADA";
export const REQUEST_STATUS_LABEL: Record<RequestStatus, string> = {
  PENDENTE: "Pendente",
  APROVADA: "Aprovada",
  REJEITADA: "Rejeitada",
};
// Dados que o aluno só altera com aprovação (chaves usadas no servidor).
export const REQUEST_FIELD_LABEL: Record<string, string> = {
  fullName: "Nome completo",
  cpf: "CPF",
  birthDate: "Data de nascimento",
};

export interface AccountRequest {
  id: string;
  field: string;
  oldValue: string | null;
  newValue: string;
  status: RequestStatus;
  requestedAt: string;
}

export interface AccountProfile {
  role: Role;
  linked: boolean;
  loginEmail: string;
  photoUrl: string | null;
  name: string;
  email: string | null;
  phone: string | null;
  whatsapp: string | null;
  cpf: string | null;
  birthDate: string | null;
  needsApproval: string[];
  requests: AccountRequest[];
}

export interface ApprovalItem {
  id: string;
  studentId: string;
  studentName: string;
  field: string;
  oldValue: string | null;
  newValue: string;
  status: RequestStatus;
  requestedAt: string;
  reviewedBy: string | null;
  reviewedAt: string | null;
}
