import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api, errorText } from "../../api/client";
import { BELT_LABEL, type Belt, type ReportData } from "../../api/types";
import { RateBar } from "../../components/AttendanceBadge";
import { BeltBadge } from "../../components/StudentBadges";
import { monthStartIso, todayIso } from "../../utils/format";

export default function AttendanceReport() {
  const [from, setFrom] = useState(monthStartIso());
  const [to, setTo] = useState(todayIso());
  const [belt, setBelt] = useState<Belt | "">("");
  const [className, setClassName] = useState("");
  const [classNames, setClassNames] = useState<string[]>([]);
  const [search, setSearch] = useState("");
  const [debounced, setDebounced] = useState("");
  const [data, setData] = useState<ReportData | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api<string[]>("/attendance/class-names").then(setClassNames).catch(() => setClassNames([]));
  }, []);

  useEffect(() => {
    const t = setTimeout(() => setDebounced(search.trim()), 300);
    return () => clearTimeout(t);
  }, [search]);

  useEffect(() => {
    if (!from || !to) return;
    const params = new URLSearchParams({ from, to });
    if (belt) params.set("belt", belt);
    if (className) params.set("className", className);
    if (debounced) params.set("search", debounced);
    let cancelled = false;
    api<ReportData>(`/attendance/report?${params}`)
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
  }, [from, to, belt, className, debounced]);

  return (
    <section>
      <Link to="/frequencia" className="text-sm text-neutral-600 hover:underline">← Frequência</Link>
      <h1 className="mt-2 text-2xl font-extrabold tracking-tight">Relatório por período</h1>

      <div className="mt-6 grid gap-3 sm:grid-cols-5">
        <div>
          <label htmlFor="from" className="label">De</label>
          <input id="from" type="date" className="input" value={from} onChange={(e) => setFrom(e.target.value)} />
        </div>
        <div>
          <label htmlFor="to" className="label">Até</label>
          <input id="to" type="date" className="input" value={to} onChange={(e) => setTo(e.target.value)} />
        </div>
        <div>
          <label htmlFor="belt" className="label">Faixa</label>
          <select id="belt" className="input" value={belt} onChange={(e) => setBelt(e.target.value as Belt | "")}>
            <option value="">Todas</option>
            {(Object.keys(BELT_LABEL) as Belt[]).map((b) => (
              <option key={b} value={b}>{BELT_LABEL[b]}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="turma" className="label">Turma</label>
          <select id="turma" className="input" value={className} onChange={(e) => setClassName(e.target.value)}>
            <option value="">Todas</option>
            {classNames.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="q" className="label">Aluno</label>
          <input id="q" type="search" className="input" placeholder="Buscar por nome" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
      </div>

      {error && <p role="alert" className="mt-4 text-sm font-medium text-brand-red">{error}</p>}

      {data && (
        <>
          <p className="mt-4 text-sm text-neutral-600">
            {data.totalSessions} {data.totalSessions === 1 ? "chamada realizada" : "chamadas realizadas"} no período. A frequência considera só as chamadas em que o aluno foi incluído.
          </p>
          <div className="mt-3 overflow-x-auto rounded-lg border border-neutral-200 bg-white">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-neutral-200 bg-neutral-50 text-neutral-600">
                <tr>
                  <th className="px-4 py-3 font-semibold">Aluno</th>
                  <th className="px-4 py-3 font-semibold">Faixa</th>
                  <th className="px-4 py-3 font-semibold">Presenças</th>
                  <th className="px-4 py-3 font-semibold">Faltas</th>
                  <th className="px-4 py-3 font-semibold">Frequência</th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((i) => (
                  <tr key={i.studentId} className="border-b border-neutral-100 last:border-0">
                    <td className="px-4 py-3 font-medium">
                      <Link to={`/frequencia/aluno/${i.studentId}`} className="hover:underline">{i.fullName}</Link>
                    </td>
                    <td className="px-4 py-3"><BeltBadge belt={i.belt} degrees={i.degrees} stripe={i.beltStripe} /></td>
                    <td className="px-4 py-3">{i.present}</td>
                    <td className="px-4 py-3">{i.absent}</td>
                    <td className="px-4 py-3"><RateBar rate={i.rate} /></td>
                  </tr>
                ))}
                {data.items.length === 0 && (
                  <tr><td colSpan={5} className="px-4 py-8 text-center text-neutral-500">Nenhum aluno encontrado com esses filtros.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </>
      )}
    </section>
  );
}
