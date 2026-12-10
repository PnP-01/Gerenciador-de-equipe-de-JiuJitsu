import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api, errorText } from "../../api/client";
import type { StudentAttendanceData } from "../../api/types";
import { AttendanceBadge } from "../../components/AttendanceBadge";
import { daysAgoIso, formatDate, todayIso } from "../../utils/format";

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded-lg border border-neutral-200 bg-white p-4">
      <p className="text-xs font-medium uppercase tracking-wide text-neutral-500">{label}</p>
      <p className="mt-1 text-2xl font-extrabold">{value}</p>
    </div>
  );
}

export function StudentAttendance({ studentId, showBack }: { studentId: string; showBack: boolean }) {
  const [from, setFrom] = useState(daysAgoIso(90));
  const [to, setTo] = useState(todayIso());
  const [data, setData] = useState<StudentAttendanceData | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const params = new URLSearchParams();
    if (from) params.set("from", from);
    if (to) params.set("to", to);
    let cancelled = false;
    api<StudentAttendanceData>(`/attendance/students/${studentId}?${params}`)
      .then((r) => {
        if (!cancelled) {
          setData(r);
          setError("");
        }
      })
      .catch((err) => !cancelled && setError(errorText(err)));
    return () => {
      cancelled = true;
    };
  }, [studentId, from, to]);

  return (
    <section>
      {showBack && <Link to={`/alunos/${studentId}`} className="text-sm text-neutral-600 hover:underline">← Perfil do aluno</Link>}
      <h1 className="mt-2 text-2xl font-extrabold tracking-tight">
        {data ? `Frequência de ${data.student.fullName}` : "Frequência"}
      </h1>

      <div className="mt-6 grid gap-3 sm:max-w-md sm:grid-cols-2">
        <div>
          <label htmlFor="from" className="label">De</label>
          <input id="from" type="date" className="input" value={from} onChange={(e) => setFrom(e.target.value)} />
        </div>
        <div>
          <label htmlFor="to" className="label">Até</label>
          <input id="to" type="date" className="input" value={to} onChange={(e) => setTo(e.target.value)} />
        </div>
      </div>

      {error && <p role="alert" className="mt-4 text-sm font-medium text-brand-red">{error}</p>}

      {data && (
        <>
          <div className="mt-6 grid gap-3 sm:grid-cols-4">
            <Stat label="Presenças no período" value={data.totals.present} />
            <Stat label="Faltas no período" value={data.totals.absent} />
            <Stat label="Frequência" value={data.totals.rate === null ? "—" : `${data.totals.rate}%`} />
            <Stat label="Desde a última graduação" value={data.sinceGraduation} />
          </div>

          <div className="mt-6 overflow-x-auto rounded-lg border border-neutral-200 bg-white">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-neutral-200 bg-neutral-50 text-neutral-600">
                <tr>
                  <th className="px-4 py-3 font-semibold">Data</th>
                  <th className="px-4 py-3 font-semibold">Horário</th>
                  <th className="px-4 py-3 font-semibold">Turma</th>
                  <th className="px-4 py-3 font-semibold">Situação</th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((i) => (
                  <tr key={i.id} className="border-b border-neutral-100 last:border-0">
                    <td className="whitespace-nowrap px-4 py-3">{formatDate(i.date)}</td>
                    <td className="px-4 py-3">{i.startTime}</td>
                    <td className="px-4 py-3">{i.className ?? "—"}</td>
                    <td className="px-4 py-3"><AttendanceBadge status={i.status} /></td>
                  </tr>
                ))}
                {data.items.length === 0 && (
                  <tr><td colSpan={4} className="px-4 py-8 text-center text-neutral-500">Nenhum registro neste período.</td></tr>
                )}
              </tbody>
            </table>
          </div>
          {data.truncated && <p className="mt-2 text-xs text-neutral-500">Mostrando os 500 registros mais recentes. Reduza o período para ver os demais.</p>}
        </>
      )}
    </section>
  );
}

// Rota /frequencia/aluno/:studentId (equipe).
export default function StudentAttendancePage() {
  const { studentId } = useParams();
  return <StudentAttendance studentId={studentId!} showBack />;
}
