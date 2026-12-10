import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api, errorText } from "../../api/client";
import { CATEGORY_LABEL, type SessionList as List } from "../../api/types";
import { daysAgoIso, formatDate, todayIso } from "../../utils/format";

const PAGE_SIZE = 20;

export default function SessionList() {
  const navigate = useNavigate();
  const [from, setFrom] = useState(daysAgoIso(30));
  const [to, setTo] = useState(todayIso());
  const [className, setClassName] = useState("");
  const [classNames, setClassNames] = useState<string[]>([]);
  const [page, setPage] = useState(1);
  const [data, setData] = useState<List | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api<string[]>("/attendance/class-names").then(setClassNames).catch(() => setClassNames([]));
  }, []);

  useEffect(() => {
    const params = new URLSearchParams({ page: String(page), pageSize: String(PAGE_SIZE) });
    if (from) params.set("from", from);
    if (to) params.set("to", to);
    if (className) params.set("className", className);

    let cancelled = false;
    setLoading(true);
    api<List>(`/attendance/sessions?${params}`)
      .then((r) => {
        if (!cancelled) {
          setData(r);
          setError("");
        }
      })
      .catch((err) => !cancelled && setError(errorText(err)))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [from, to, className, page]);

  const totalPages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;

  return (
    <section>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold tracking-tight">Frequência</h1>
        <div className="flex gap-2">
          <Link to="/frequencia/relatorio" className="btn-secondary">Relatório por período</Link>
          <Link to="/frequencia/nova" className="btn-primary">Nova chamada</Link>
        </div>
      </div>

      <div className="mt-6 grid gap-3 sm:grid-cols-3">
        <div>
          <label htmlFor="from" className="label">De</label>
          <input id="from" type="date" className="input" value={from} onChange={(e) => { setFrom(e.target.value); setPage(1); }} />
        </div>
        <div>
          <label htmlFor="to" className="label">Até</label>
          <input id="to" type="date" className="input" value={to} onChange={(e) => { setTo(e.target.value); setPage(1); }} />
        </div>
        <div>
          <label htmlFor="turma" className="label">Turma</label>
          <select id="turma" className="input" value={className} onChange={(e) => { setClassName(e.target.value); setPage(1); }}>
            <option value="">Todas as turmas</option>
            {classNames.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>
      </div>

      {error && <p role="alert" className="mt-4 text-sm font-medium text-brand-red">{error}</p>}

      <div className="mt-4 overflow-x-auto rounded-lg border border-neutral-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-neutral-200 bg-neutral-50 text-neutral-600">
            <tr>
              <th className="px-4 py-3 font-semibold">Data</th>
              <th className="px-4 py-3 font-semibold">Horário</th>
              <th className="px-4 py-3 font-semibold">Turma</th>
              <th className="px-4 py-3 font-semibold">Presentes</th>
              <th className="px-4 py-3 font-semibold">Faltas</th>
            </tr>
          </thead>
          <tbody className={loading ? "opacity-60" : ""}>
            {data?.items.map((s) => (
              <tr key={s.id} className="cursor-pointer border-b border-neutral-100 last:border-0 hover:bg-neutral-50" onClick={() => navigate(`/frequencia/${s.id}`)}>
                <td className="whitespace-nowrap px-4 py-3 font-medium">
                  <Link to={`/frequencia/${s.id}`} onClick={(e) => e.stopPropagation()} className="hover:underline">{formatDate(s.date)}</Link>
                </td>
                <td className="px-4 py-3">{s.startTime}</td>
                <td className="px-4 py-3">
                  {s.className ?? "—"}
                  {s.category && <span className="ml-2 text-xs text-neutral-500">{CATEGORY_LABEL[s.category]}</span>}
                </td>
                <td className="px-4 py-3">{s.present}</td>
                <td className="px-4 py-3">{s.absent}</td>
              </tr>
            ))}
            {data && data.items.length === 0 && (
              <tr><td colSpan={5} className="px-4 py-8 text-center text-neutral-500">Nenhuma chamada neste período.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      {data && data.total > 0 && (
        <div className="mt-4 flex items-center justify-between text-sm text-neutral-600">
          <span>{data.total} {data.total === 1 ? "chamada" : "chamadas"}</span>
          <div className="flex gap-2">
            <button className="btn-secondary" disabled={page <= 1} onClick={() => setPage(page - 1)}>Anterior</button>
            <button className="btn-secondary" disabled={page >= totalPages} onClick={() => setPage(page + 1)}>Próxima</button>
          </div>
        </div>
      )}
    </section>
  );
}
