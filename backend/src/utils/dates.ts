// Data de hoje (AAAA-MM-DD) no fuso de Brasília, independente do fuso do servidor.
export function todayBrasilIso(now: Date = new Date()): string {
  return now.toLocaleDateString("sv-SE", { timeZone: "America/Sao_Paulo" });
}
