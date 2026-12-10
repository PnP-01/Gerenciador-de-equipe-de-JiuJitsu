import type { AgeCategory } from "@prisma/client";

// Até esta idade o aluno é tratado como infantil nos critérios de graduação.
export const ADULT_FROM_AGE = 16;
export const categoryFor = (age: number): AgeCategory => (age >= ADULT_FROM_AGE ? "ADULTO" : "INFANTIL");

export interface Criteria {
  minAttendances: number;
  minMonths: number;
}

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
  progress: number | null; // 0 a 100; null quando não há critério configurado
  eligible: boolean;
}

// O progresso conta desde a última graduação (ou desde a entrada na equipe, se nunca graduou).
export const progressStart = (s: { lastGraduationAt: Date | null; joinedAt: Date }) => s.lastGraduationAt ?? s.joinedAt;

// Presenças no próprio dia da graduação pertencem à faixa anterior; na entrada, contam.
export const attendanceFromTime = (s: { lastGraduationAt: Date | null; joinedAt: Date }) =>
  s.lastGraduationAt ? s.lastGraduationAt.getTime() + 1 : s.joinedAt.getTime();

// Meses completos entre a data de início (data pura em UTC) e hoje.
export function monthsBetween(since: Date, now: Date): number {
  let months = (now.getFullYear() - since.getUTCFullYear()) * 12 + (now.getMonth() - since.getUTCMonth());
  if (now.getDate() < since.getUTCDate()) months--;
  return Math.max(0, months);
}

export function computeProgress(input: {
  category: AgeCategory;
  since: Date;
  attendances: number;
  criteria: Criteria | null;
  now?: Date;
}): Progress {
  const now = input.now ?? new Date();
  const monthsInBelt = monthsBetween(input.since, now);
  const targetAttendances = input.criteria && input.criteria.minAttendances > 0 ? input.criteria.minAttendances : null;
  const targetMonths = input.criteria && input.criteria.minMonths > 0 ? input.criteria.minMonths : null;

  const parts: number[] = [];
  if (targetAttendances) parts.push(Math.min(input.attendances / targetAttendances, 1));
  if (targetMonths) parts.push(Math.min(monthsInBelt / targetMonths, 1));

  const eligible = parts.length > 0 && parts.every((p) => p >= 1);
  // O menor dos critérios manda; só mostra 100% quando todos foram atingidos.
  const progress = parts.length === 0 ? null : eligible ? 100 : Math.min(99, Math.floor(Math.min(...parts) * 100));

  return {
    category: input.category,
    since: input.since.toISOString().slice(0, 10),
    criteriaConfigured: parts.length > 0,
    attendances: input.attendances,
    targetAttendances,
    missingAttendances: targetAttendances ? Math.max(targetAttendances - input.attendances, 0) : null,
    monthsInBelt,
    targetMonths,
    missingMonths: targetMonths ? Math.max(targetMonths - monthsInBelt, 0) : null,
    progress,
    eligible,
  };
}
