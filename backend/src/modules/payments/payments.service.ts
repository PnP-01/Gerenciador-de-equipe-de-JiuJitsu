import type { Payment } from "@prisma/client";
import { prisma } from "../../config/prisma";
import { AppError } from "../../utils/AppError";
import { audit } from "../../utils/audit";
import { todayBrasilIso } from "../../utils/dates";
import { addMonths, dueDateFor, monthEnd, statusOf, summarize } from "./month";
import type { MarkInput, SettingsInput } from "./payments.schema";

const SETTINGS_ID = 1;
const toDate = (s: string) => new Date(`${s}T00:00:00.000Z`);
const iso = (d: Date) => d.toISOString().slice(0, 10);

export async function getSettings() {
  const s = await prisma.teamSettings.upsert({ where: { id: SETTINGS_ID }, update: {}, create: { id: SETTINGS_ID } });
  return { monthlyFee: Number(s.monthlyFee), dueDay: s.dueDay };
}

export async function saveSettings(actorId: string, input: SettingsInput) {
  const before = await getSettings();
  const s = await prisma.teamSettings.upsert({
    where: { id: SETTINGS_ID },
    update: input,
    create: { id: SETTINGS_ID, ...input },
  });
  const after = { monthlyFee: Number(s.monthlyFee), dueDay: s.dueDay };
  await audit({ userId: actorId, action: "PAYMENT_SETTINGS_SAVED", entity: "TeamSettings", entityId: "1", before, after });
  return after;
}

interface StudentLite {
  id: string;
  fullName: string;
  whatsapp: string | null;
  phone: string | null;
}

// Uma linha do checklist do mês. Sem registro no banco, vale o valor e o vencimento atuais (nada é gravado).
function buildItem(
  s: StudentLite,
  p: Payment | undefined,
  month: string,
  settings: { monthlyFee: number; dueDay: number },
  today: string,
) {
  const dueDate = p?.dueDate ?? dueDateFor(month, settings.dueDay);
  return {
    studentId: s.id,
    fullName: s.fullName,
    contact: s.whatsapp ?? s.phone,
    paymentId: p?.id ?? null,
    amount: p ? Number(p.amount) : settings.monthlyFee,
    dueDate: iso(dueDate),
    status: statusOf(p?.status === "PAGO", iso(dueDate), today),
    paidAt: p?.paidAt ? iso(p.paidAt) : null,
    notes: p?.notes ?? null,
  };
}

const studentSelect = { id: true, fullName: true, whatsapp: true, phone: true } as const;

// Checklist do mês: alunos ativos que já tinham entrado na equipe até o fim do mês,
// mais qualquer aluno que já tenha registro de pagamento naquele mês.
export async function monthOverview(month: string) {
  const [settings, students, payments] = await Promise.all([
    getSettings(),
    prisma.student.findMany({
      where: {
        OR: [
          { status: "ATIVO", joinedAt: { lte: monthEnd(month) } },
          { payments: { some: { referenceMonth: month } } },
        ],
      },
      select: studentSelect,
      orderBy: { fullName: "asc" },
    }),
    prisma.payment.findMany({ where: { referenceMonth: month } }),
  ]);

  const today = todayBrasilIso();
  const byStudent = new Map(payments.map((p) => [p.studentId, p]));
  const items = students.map((s) => buildItem(s, byStudent.get(s.id), month, settings, today));
  return { month, settings, summary: summarize(items), items };
}

// Marcar (ou desmarcar) o pagamento de um aluno em um mês. Cria o registro na primeira marcação.
export async function mark(actorId: string, month: string, studentId: string, input: MarkInput) {
  const today = todayBrasilIso();
  if (month > addMonths(today.slice(0, 7), 12)) {
    throw new AppError(400, "Não é possível registrar mensalidade com mais de 12 meses de antecedência");
  }
  if (input.paidAt && input.paidAt > today) {
    throw new AppError(400, "A data do pagamento não pode estar no futuro");
  }

  const student = await prisma.student.findUnique({ where: { id: studentId }, select: studentSelect });
  if (!student) throw new AppError(404, "Aluno não encontrado");

  const settings = await getSettings();
  const where = { studentId_referenceMonth: { studentId, referenceMonth: month } };
  const existing = await prisma.payment.findUnique({ where });

  const paidAt = input.paid
    ? toDate(input.paidAt ?? (existing?.status === "PAGO" && existing.paidAt ? iso(existing.paidAt) : today))
    : null;
  const status = input.paid ? ("PAGO" as const) : ("PENDENTE" as const);

  const row = await prisma.payment.upsert({
    where,
    create: {
      studentId,
      referenceMonth: month,
      amount: input.amount ?? settings.monthlyFee,
      dueDate: dueDateFor(month, settings.dueDay),
      status,
      paidAt,
      notes: input.notes ?? null,
    },
    update: {
      status,
      paidAt,
      ...(input.amount !== undefined ? { amount: input.amount } : {}),
      ...(input.notes !== undefined ? { notes: input.notes } : {}),
    },
  });

  await audit({
    userId: actorId,
    action: input.paid ? "PAYMENT_MARKED_PAID" : "PAYMENT_MARKED_PENDING",
    entity: "Payment",
    entityId: row.id,
    before: existing
      ? { status: existing.status, amount: Number(existing.amount), paidAt: existing.paidAt ? iso(existing.paidAt) : null }
      : { status: "SEM_REGISTRO" },
    after: { student: student.fullName, month, status, amount: Number(row.amount), paidAt: row.paidAt ? iso(row.paidAt) : null },
  });

  return buildItem(student, row, month, settings, today);
}

// Histórico de mensalidades de um aluno: últimos 12 meses (a partir do mês em que entrou na equipe).
export async function studentPayments(studentId: string) {
  const student = await prisma.student.findUnique({
    where: { id: studentId },
    select: { id: true, fullName: true, joinedAt: true },
  });
  if (!student) throw new AppError(404, "Aluno não encontrado");

  const today = todayBrasilIso();
  const settings = await getSettings();
  const current = today.slice(0, 7);
  const joined = iso(student.joinedAt).slice(0, 7);
  const months = Array.from({ length: 12 }, (_, i) => addMonths(current, -i)).filter((m) => m >= joined);

  const payments = await prisma.payment.findMany({ where: { studentId, referenceMonth: { in: months } } });
  const byMonth = new Map(payments.map((p) => [p.referenceMonth, p]));

  const items = months.map((m) => {
    const p = byMonth.get(m);
    const dueDate = p?.dueDate ?? dueDateFor(m, settings.dueDay);
    return {
      month: m,
      amount: p ? Number(p.amount) : settings.monthlyFee,
      dueDate: iso(dueDate),
      status: statusOf(p?.status === "PAGO", iso(dueDate), today),
      paidAt: p?.paidAt ? iso(p.paidAt) : null,
      notes: p?.notes ?? null,
    };
  });

  const s = summarize(items);
  return {
    student: { id: student.id, fullName: student.fullName },
    totals: { paid: s.paid, pending: s.pending, overdue: s.overdue, openAmount: s.open, overdueAmount: s.overdueAmount },
    items,
  };
}
