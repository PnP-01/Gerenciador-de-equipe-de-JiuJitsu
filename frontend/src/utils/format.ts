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
