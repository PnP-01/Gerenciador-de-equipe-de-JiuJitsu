import type { AgeCategory, Prisma } from "@prisma/client";
import { prisma } from "../../config/prisma";
import { AppError } from "../../utils/AppError";
import { calcAge } from "../../utils/age";
import { audit } from "../../utils/audit";
import { attendanceFromTime, categoryFor } from "../graduations/progress";
import type {
  CreateSessionInput,
  HistoryQuery,
  ListSessionsQuery,
  ReportQuery,
  UpdateSessionInput,
} from "./attendance.schema";

const toDate = (s: string) => new Date(`${s}T00:00:00.000Z`);
const iso = (d: Date) => d.toISOString().slice(0, 10);

function dateRange(from?: string, to?: string): Prisma.DateTimeFilter | undefined {
  if (!from && !to) return undefined;
  return { ...(from ? { gte: toDate(from) } : {}), ...(to ? { lte: toDate(to) } : {}) };
}

const rate = (present: number, absent: number) =>
  present + absent > 0 ? Math.round((present / (present + absent)) * 100) : null;

// Alunos ativos disponíveis para a chamada (opcionalmente só infantil ou só adulto).
export async function roster(category?: AgeCategory) {
  const rows = await prisma.student.findMany({
    where: { status: "ATIVO" },
    select: { id: true, fullName: true, birthDate: true, belt: true, degrees: true, beltStripe: true },
    orderBy: { fullName: "asc" },
  });
  return rows
    .map((r) => {
      const age = calcAge(r.birthDate);
      return { id: r.id, fullName: r.fullName, belt: r.belt, degrees: r.degrees, beltStripe: r.beltStripe, age, category: categoryFor(age) };
    })
    .filter((r) => !category || r.category === category);
}

export async function classNames() {
  const rows = await prisma.classSession.findMany({
    where: { className: { not: null } },
    distinct: ["className"],
    select: { className: true },
    orderBy: { className: "asc" },
  });
  return rows.map((r) => r.className!);
}

async function assertStudentsExist(ids: string[]) {
  const found = await prisma.student.count({ where: { id: { in: ids } } });
  if (found !== new Set(ids).size) throw new AppError(400, "A chamada contém aluno que não existe mais");
}

async function findDuplicate(date: Date, startTime: string, className: string | null, excludeId?: string) {
  return prisma.classSession.findFirst({
    where: { date, startTime, className, ...(excludeId ? { NOT: { id: excludeId } } : {}) },
  });
}

const DUPLICATE_MESSAGE = "Já existe uma chamada para esta data, horário e turma. Abra-a na lista para editar.";

export async function createSession(actorId: string, input: CreateSessionInput) {
  await assertStudentsExist(input.records.map((r) => r.studentId));
  if (await findDuplicate(input.date, input.startTime, input.className ?? null)) {
    throw new AppError(409, DUPLICATE_MESSAGE);
  }

  const session = await prisma.classSession.create({
    data: {
      date: input.date,
      startTime: input.startTime,
      className: input.className ?? null,
      category: input.category ?? null,
      createdById: actorId,
      attendances: { createMany: { data: input.records } },
    },
  });

  await audit({
    userId: actorId,
    action: "ATTENDANCE_SESSION_CREATED",
    entity: "ClassSession",
    entityId: session.id,
    after: {
      date: iso(session.date),
      startTime: session.startTime,
      className: session.className,
      present: input.records.filter((r) => r.status === "PRESENTE").length,
      absent: input.records.filter((r) => r.status === "FALTA").length,
    },
  });
  return { id: session.id };
}

export async function getSession(id: string) {
  const s = await prisma.classSession.findUnique({
    where: { id },
    include: {
      attendances: {
        include: { student: { select: { fullName: true, belt: true, degrees: true, beltStripe: true } } },
      },
    },
  });
  if (!s) throw new AppError(404, "Chamada não encontrada");
  return {
    id: s.id,
    date: iso(s.date),
    startTime: s.startTime,
    className: s.className,
    category: s.category,
    records: s.attendances
      .map((a) => ({
        studentId: a.studentId,
        fullName: a.student.fullName,
        belt: a.student.belt,
        degrees: a.student.degrees,
        beltStripe: a.student.beltStripe,
        status: a.status,
      }))
      .sort((a, b) => a.fullName.localeCompare(b.fullName, "pt-BR")),
  };
}

export async function updateSession(actorId: string, id: string, input: UpdateSessionInput) {
  const session = await prisma.classSession.findUnique({ where: { id }, include: { attendances: true } });
  if (!session) throw new AppError(404, "Chamada não encontrada");

  const next = {
    date: input.date ?? session.date,
    startTime: input.startTime ?? session.startTime,
    className: input.className === undefined ? session.className : input.className,
    category: input.category === undefined ? session.category : input.category,
  };
  if (await findDuplicate(next.date, next.startTime, next.className, id)) {
    throw new AppError(409, DUPLICATE_MESSAGE);
  }
  if (input.records) await assertStudentsExist(input.records.map((r) => r.studentId));

  const before = new Map(session.attendances.map((a) => [a.studentId, a.status]));
  const changes = (input.records ?? [])
    .filter((r) => before.get(r.studentId) !== r.status)
    .map((r) => ({ studentId: r.studentId, from: before.get(r.studentId) ?? null, to: r.status }));

  await prisma.$transaction(async (tx) => {
    await tx.classSession.update({ where: { id }, data: next });
    for (const r of input.records ?? []) {
      await tx.attendance.upsert({
        where: { sessionId_studentId: { sessionId: id, studentId: r.studentId } },
        create: { sessionId: id, studentId: r.studentId, status: r.status },
        update: { status: r.status },
      });
    }
  });

  await audit({
    userId: actorId,
    action: "ATTENDANCE_SESSION_UPDATED",
    entity: "ClassSession",
    entityId: id,
    before: { date: iso(session.date), startTime: session.startTime, className: session.className },
    after: { date: iso(next.date), startTime: next.startTime, className: next.className, changes },
  });
}

export async function removeSession(actorId: string, id: string) {
  const session = await prisma.classSession.findUnique({ where: { id }, include: { attendances: true } });
  if (!session) throw new AppError(404, "Chamada não encontrada");
  await prisma.classSession.delete({ where: { id } }); // as presenças saem junto (cascata)
  await audit({
    userId: actorId,
    action: "ATTENDANCE_SESSION_DELETED",
    entity: "ClassSession",
    entityId: id,
    before: {
      date: iso(session.date),
      startTime: session.startTime,
      className: session.className,
      records: session.attendances.length,
    },
  });
}

export async function listSessions(q: ListSessionsQuery) {
  const range = dateRange(q.from, q.to);
  const where: Prisma.ClassSessionWhereInput = {
    ...(range ? { date: range } : {}),
    ...(q.className ? { className: q.className } : {}),
  };
  const [total, rows] = await prisma.$transaction([
    prisma.classSession.count({ where }),
    prisma.classSession.findMany({
      where,
      orderBy: [{ date: "desc" }, { startTime: "desc" }],
      skip: (q.page - 1) * q.pageSize,
      take: q.pageSize,
      include: { attendances: { select: { status: true } } },
    }),
  ]);
  return {
    items: rows.map((r) => ({
      id: r.id,
      date: iso(r.date),
      startTime: r.startTime,
      className: r.className,
      category: r.category,
      present: r.attendances.filter((a) => a.status === "PRESENTE").length,
      absent: r.attendances.filter((a) => a.status === "FALTA").length,
    })),
    total,
    page: q.page,
    pageSize: q.pageSize,
  };
}

// Histórico individual de frequência (a equipe vê qualquer aluno; o aluno, só o próprio).
export async function studentHistory(studentId: string, q: HistoryQuery) {
  const student = await prisma.student.findUnique({
    where: { id: studentId },
    select: { id: true, fullName: true, joinedAt: true, lastGraduationAt: true },
  });
  if (!student) throw new AppError(404, "Aluno não encontrado");

  const range = dateRange(q.from, q.to);
  const where: Prisma.AttendanceWhereInput = { studentId, ...(range ? { session: { date: range } } : {}) };
  const LIMIT = 500;

  const [grouped, since, rows] = await Promise.all([
    prisma.attendance.groupBy({ by: ["status"], where, _count: { _all: true } }),
    prisma.attendance.count({
      where: {
        studentId,
        status: "PRESENTE",
        session: { date: { gte: new Date(attendanceFromTime(student)) } },
      },
    }),
    prisma.attendance.findMany({
      where,
      include: { session: true },
      orderBy: [{ session: { date: "desc" } }, { session: { startTime: "desc" } }],
      take: LIMIT,
    }),
  ]);

  const count = (status: "PRESENTE" | "FALTA") => grouped.find((g) => g.status === status)?._count._all ?? 0;
  const present = count("PRESENTE");
  const absent = count("FALTA");

  return {
    student: { id: student.id, fullName: student.fullName },
    totals: { present, absent, total: present + absent, rate: rate(present, absent) },
    sinceGraduation: since,
    truncated: present + absent > LIMIT,
    items: rows.map((r) => ({
      id: r.id,
      date: iso(r.session.date),
      startTime: r.session.startTime,
      className: r.session.className,
      status: r.status,
    })),
  };
}

// Relatório por período: todos os alunos ativos que atendem aos filtros, com 0 quando não há registro.
export async function report(q: ReportQuery) {
  const sessionWhere: Prisma.ClassSessionWhereInput = {
    date: { gte: toDate(q.from), lte: toDate(q.to) },
    ...(q.className ? { className: q.className } : {}),
  };
  const students = await prisma.student.findMany({
    where: {
      status: "ATIVO",
      ...(q.belt ? { belt: q.belt } : {}),
      ...(q.search ? { fullName: { contains: q.search, mode: "insensitive" } } : {}),
    },
    select: { id: true, fullName: true, belt: true, degrees: true, beltStripe: true },
    orderBy: { fullName: "asc" },
  });

  const [totalSessions, grouped] = await Promise.all([
    prisma.classSession.count({ where: sessionWhere }),
    prisma.attendance.groupBy({
      by: ["studentId", "status"],
      where: { studentId: { in: students.map((s) => s.id) }, session: sessionWhere },
      _count: { _all: true },
    }),
  ]);

  const counts = new Map<string, { present: number; absent: number }>();
  for (const g of grouped) {
    const c = counts.get(g.studentId) ?? { present: 0, absent: 0 };
    if (g.status === "PRESENTE") c.present = g._count._all;
    else c.absent = g._count._all;
    counts.set(g.studentId, c);
  }

  const items = students
    .map((s) => {
      const c = counts.get(s.id) ?? { present: 0, absent: 0 };
      return { studentId: s.id, fullName: s.fullName, belt: s.belt, degrees: s.degrees, beltStripe: s.beltStripe, ...c, rate: rate(c.present, c.absent) };
    })
    .sort((a, b) => b.present - a.present || a.fullName.localeCompare(b.fullName, "pt-BR"));

  return { totalSessions, items };
}
