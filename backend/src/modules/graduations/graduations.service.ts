import type { Belt, Prisma, Stripe } from "@prisma/client";
import { prisma } from "../../config/prisma";
import { AppError } from "../../utils/AppError";
import { calcAge } from "../../utils/age";
import { audit } from "../../utils/audit";
import type { CertificateData } from "./certificate";
import type { CriterionInput, RegisterInput } from "./graduations.schema";
import { attendanceFromTime, categoryFor, computeProgress, progressStart } from "./progress";

interface StudentCore {
  id: string;
  fullName: string;
  birthDate: Date;
  belt: Belt;
  degrees: number;
  beltStripe: Stripe;
  joinedAt: Date;
  lastGraduationAt: Date | null;
}

const iso = (d: Date | null) => (d ? d.toISOString().slice(0, 10) : null);

async function loadCriteria() {
  const rows = await prisma.graduationCriteria.findMany();
  return new Map(rows.map((r) => [`${r.belt}:${r.category}`, r]));
}

// Presenças (PRESENTE) de cada aluno desde o início do período atual na faixa.
async function attendanceCounts(students: StudentCore[]) {
  const counts = new Map<string, number>();
  if (students.length === 0) return counts;

  const from = new Map(students.map((s) => [s.id, attendanceFromTime(s)]));
  const rows = await prisma.attendance.findMany({
    where: { status: "PRESENTE", studentId: { in: students.map((s) => s.id) } },
    select: { studentId: true, session: { select: { date: true } } },
  });
  for (const r of rows) {
    if (r.session.date.getTime() >= from.get(r.studentId)!) {
      counts.set(r.studentId, (counts.get(r.studentId) ?? 0) + 1);
    }
  }
  return counts;
}

function progressOf(s: StudentCore, criteria: Awaited<ReturnType<typeof loadCriteria>>, attendances: number) {
  const category = categoryFor(calcAge(s.birthDate));
  return computeProgress({
    category,
    since: progressStart(s),
    attendances,
    criteria: criteria.get(`${s.belt}:${category}`) ?? null,
  });
}

const studentSelect = {
  id: true,
  fullName: true,
  birthDate: true,
  belt: true,
  degrees: true,
  beltStripe: true,
  joinedAt: true,
  lastGraduationAt: true,
} satisfies Prisma.StudentSelect;

export const listCriteria = () =>
  prisma.graduationCriteria.findMany({ orderBy: [{ category: "asc" }, { belt: "asc" }] });

export async function saveCriterion(actorId: string, input: CriterionInput) {
  const where = { belt_category: { belt: input.belt, category: input.category } };
  const before = await prisma.graduationCriteria.findUnique({ where });
  const saved = await prisma.graduationCriteria.upsert({
    where,
    create: input,
    update: { minAttendances: input.minAttendances, minMonths: input.minMonths },
  });
  await audit({
    userId: actorId,
    action: "GRADUATION_CRITERIA_SAVED",
    entity: "GraduationCriteria",
    entityId: saved.id,
    before,
    after: saved,
  });
  return saved;
}

export async function overview() {
  const students = await prisma.student.findMany({
    where: { status: "ATIVO" },
    select: studentSelect,
    orderBy: { fullName: "asc" },
  });
  const [criteria, counts] = await Promise.all([loadCriteria(), attendanceCounts(students)]);

  const items = students.map((s) => ({
    studentId: s.id,
    fullName: s.fullName,
    age: calcAge(s.birthDate),
    belt: s.belt,
    degrees: s.degrees,
    beltStripe: s.beltStripe,
    progress: progressOf(s, criteria, counts.get(s.id) ?? 0),
  }));
  // Quem já atingiu a meta primeiro; depois, do maior para o menor progresso.
  return items.sort(
    (a, b) =>
      Number(b.progress.eligible) - Number(a.progress.eligible) ||
      (b.progress.progress ?? -1) - (a.progress.progress ?? -1) ||
      a.fullName.localeCompare(b.fullName, "pt-BR"),
  );
}

export async function detail(studentId: string, isStudentView: boolean) {
  const student = await prisma.student.findUnique({ where: { id: studentId }, select: studentSelect });
  if (!student) throw new AppError(404, "Aluno não encontrado");

  const [criteria, counts, history] = await Promise.all([
    loadCriteria(),
    attendanceCounts([student]),
    prisma.graduationHistory.findMany({
      where: { studentId },
      orderBy: [{ date: "desc" }, { createdAt: "desc" }],
      include: { registeredBy: { select: { name: true } } },
    }),
  ]);

  return {
    student: {
      id: student.id,
      fullName: student.fullName,
      age: calcAge(student.birthDate),
      belt: student.belt,
      degrees: student.degrees,
      beltStripe: student.beltStripe,
      joinedAt: iso(student.joinedAt),
      lastGraduationAt: iso(student.lastGraduationAt),
    },
    progress: progressOf(student, criteria, counts.get(student.id) ?? 0),
    history: history.map((h) => ({
      id: h.id,
      date: iso(h.date),
      fromBelt: h.fromBelt,
      toBelt: h.toBelt,
      fromDegrees: h.fromDegrees,
      toDegrees: h.toDegrees,
      fromStripe: h.fromStripe,
      toStripe: h.toStripe,
      registeredBy: h.registeredBy.name,
      ...(isStudentView ? {} : { notes: h.notes }),
    })),
  };
}

// A decisão de graduar é sempre do professor: nada aqui acontece sozinho.
export async function register(actorId: string, studentId: string, input: RegisterInput) {
  const student = await prisma.student.findUnique({ where: { id: studentId }, select: studentSelect });
  if (!student) throw new AppError(404, "Aluno não encontrado");

  const toStripe = input.toStripe ?? "NENHUMA";
  if (input.toBelt === student.belt && input.toDegrees === student.degrees && toStripe === student.beltStripe) {
    throw new AppError(400, "O aluno já está exatamente nesta faixa, listra e grau");
  }
  if (input.date < student.joinedAt) {
    throw new AppError(400, "A data não pode ser anterior à entrada do aluno na equipe");
  }
  if (student.lastGraduationAt && input.date < student.lastGraduationAt) {
    throw new AppError(400, "A data não pode ser anterior à última graduação");
  }

  const [entry] = await prisma.$transaction([
    prisma.graduationHistory.create({
      data: {
        studentId,
        fromBelt: student.belt,
        toBelt: input.toBelt,
        fromDegrees: student.degrees,
        toDegrees: input.toDegrees,
        fromStripe: student.beltStripe,
        toStripe,
        date: input.date,
        notes: input.notes ?? null,
        registeredById: actorId,
      },
    }),
    prisma.student.update({
      where: { id: studentId },
      data: { belt: input.toBelt, degrees: input.toDegrees, beltStripe: toStripe, lastGraduationAt: input.date },
    }),
  ]);

  await audit({
    userId: actorId,
    action: "GRADUATION_REGISTERED",
    entity: "Student",
    entityId: studentId,
    before: { belt: student.belt, degrees: student.degrees, beltStripe: student.beltStripe, lastGraduationAt: iso(student.lastGraduationAt) },
    after: { belt: input.toBelt, degrees: input.toDegrees, beltStripe: toStripe, lastGraduationAt: iso(input.date), historyId: entry.id },
  });
  return entry;
}

// Certificado da faixa atual do aluno.
export async function certificateForStudent(studentId: string): Promise<CertificateData & { studentId: string }> {
  const student = await prisma.student.findUnique({ where: { id: studentId }, select: studentSelect });
  if (!student) throw new AppError(404, "Aluno não encontrado");
  const latest = await prisma.graduationHistory.findFirst({
    where: { studentId },
    orderBy: [{ date: "desc" }, { createdAt: "desc" }],
    include: { registeredBy: { select: { name: true } } },
  });
  return {
    studentId,
    studentName: student.fullName,
    belt: student.belt,
    degrees: student.degrees,
    stripe: student.beltStripe,
    date: student.lastGraduationAt ?? student.joinedAt,
    professor: latest?.registeredBy.name ?? null,
  };
}

// Certificado de uma graduação específica do histórico.
export async function certificateForHistory(historyId: string): Promise<CertificateData & { studentId: string }> {
  const entry = await prisma.graduationHistory.findUnique({
    where: { id: historyId },
    include: { student: { select: { fullName: true } }, registeredBy: { select: { name: true } } },
  });
  if (!entry) throw new AppError(404, "Registro de graduação não encontrado");
  return {
    studentId: entry.studentId,
    studentName: entry.student.fullName,
    belt: entry.toBelt,
    degrees: entry.toDegrees,
    stripe: entry.toStripe,
    date: entry.date,
    professor: entry.registeredBy.name,
  };
}
