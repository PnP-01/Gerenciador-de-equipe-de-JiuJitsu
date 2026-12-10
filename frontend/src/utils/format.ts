export function formatDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  const [y, m, d] = iso.split("-");
  return `${d}/${m}/${y}`;
}

export function formatCpf(digits: string | null | undefined): string {
  if (!digits) return "—";
  return digits.length === 11 ? digits.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, "$1.$2.$3-$4") : digits;
}

// Data de hoje no fuso do computador, no formato AAAA-MM-DD (o que o input type="date" usa).
export function todayIso(): string {
  return new Date().toLocaleDateString("sv-SE");
}

// Data de N dias atrás, no fuso do computador (AAAA-MM-DD).
export function daysAgoIso(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d.toLocaleDateString("sv-SE");
}

// Primeiro dia do mês atual (AAAA-MM-DD).
export function monthStartIso(): string {
  const d = new Date();
  d.setDate(1);
  return d.toLocaleDateString("sv-SE");
}

// Hora atual (HH:MM).
export function nowTime(): string {
  return new Date().toTimeString().slice(0, 5);
}

const BRL = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
export const formatMoney = (n: number): string => BRL.format(n);

// Converte o que a pessoa digitou ("150", "150,50", "1.250,00", "150.50") em número. Devolve null se for inválido.
export function parseMoney(text: string): number | null {
  const t = text.trim().replace(/[R$\s]/g, "");
  if (!t) return null;
  const normalized = t.includes(",") ? t.replace(/\./g, "").replace(",", ".") : t;
  if (!/^\d+(\.\d{1,2})?$/.test(normalized)) return null;
  return Number(normalized);
}

// Mês atual no formato AAAA-MM.
export const currentMonth = (): string => todayIso().slice(0, 7);

export function shiftMonth(month: string, delta: number): string {
  const [y, m] = month.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1 + delta, 1)).toISOString().slice(0, 7);
}

// "2026-12" → "dezembro de 2026"
export function monthLabel(month: string): string {
  return new Date(`${month}-01T00:00:00Z`).toLocaleDateString("pt-BR", { month: "long", year: "numeric", timeZone: "UTC" });
}

// Mostra o valor de uma solicitação de alteração de forma legível (CPF e datas formatados).
export function formatRequestValue(field: string, value: string | null): string {
  if (value === null || value === "") return "(vazio)";
  if (field === "cpf") return formatCpf(value);
  if (field === "birthDate") return formatDate(value);
  return value;
}
