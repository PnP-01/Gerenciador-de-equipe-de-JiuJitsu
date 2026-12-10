// Regras de calendário e de situação das mensalidades (funções puras, fáceis de testar).

export type PaymentState = "PAGO" | "PENDENTE" | "ATRASADO";

const parseMonth = (m: string) => {
  const [y, mo] = m.split("-").map(Number);
  return { y, mo };
};

export function daysInMonth(m: string): number {
  const { y, mo } = parseMonth(m);
  return new Date(Date.UTC(y, mo, 0)).getUTCDate();
}

// Vencimento no dia escolhido; em meses mais curtos vale o último dia (ex.: dia 31 em fevereiro = 28 ou 29).
export function dueDateFor(m: string, dueDay: number): Date {
  const { y, mo } = parseMonth(m);
  return new Date(Date.UTC(y, mo - 1, Math.min(dueDay, daysInMonth(m))));
}

export function monthEnd(m: string): Date {
  const { y, mo } = parseMonth(m);
  return new Date(Date.UTC(y, mo, 0));
}

export function addMonths(m: string, delta: number): string {
  const { y, mo } = parseMonth(m);
  return new Date(Date.UTC(y, mo - 1 + delta, 1)).toISOString().slice(0, 7);
}

// "Atrasado" não é gravado: é uma mensalidade não paga cujo vencimento já passou.
export function statusOf(paid: boolean, dueIso: string, todayIso: string): PaymentState {
  if (paid) return "PAGO";
  return dueIso < todayIso ? "ATRASADO" : "PENDENTE";
}

const cents = (n: number) => Math.round(n * 100);

export function summarize(items: { amount: number; status: PaymentState }[]) {
  const sum = (list: typeof items) => list.reduce((acc, i) => acc + cents(i.amount), 0) / 100;
  const paid = items.filter((i) => i.status === "PAGO");
  const overdue = items.filter((i) => i.status === "ATRASADO");
  const pending = items.filter((i) => i.status === "PENDENTE");
  return {
    students: items.length,
    paid: paid.length,
    pending: pending.length,
    overdue: overdue.length,
    expected: sum(items),
    received: sum(paid),
    open: sum([...pending, ...overdue]),
    overdueAmount: sum(overdue),
    rate: items.length > 0 ? Math.round((paid.length / items.length) * 100) : null,
  };
}
