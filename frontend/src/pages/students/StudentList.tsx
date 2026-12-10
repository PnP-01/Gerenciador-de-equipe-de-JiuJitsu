import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api, errorText } from "../../api/client";
import { BELT_LABEL, STATUS_LABEL, type Belt, type StudentList as List, type StudentStatus } from "../../api/types";
import { BeltBadge, StatusBadge } from "../../components/StudentBadges";

const PAGE_SIZE = 20;

export default function StudentList() {
  const navigate = useNavigate();
  const [search, setSearch] = useState("");
  const [debounced, setDebounced] = useState("");
  const [status, setStatus] = useState<StudentStatus | "">("");
  const [belt, setBelt] = useState<Belt | "">("");
  const [page, setPage] = useState(1);
  const [data, setData] = useState<List | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  // Espera o usuário parar de digitar antes de buscar.
  useEffect(() => {
    const t = setTimeout(() => {
      setDebounced(search.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(t);
  }, [search]);

  useEffect(() => {
    const params = new URLSearchParams({ page: String(page), pageSize: String(PAGE_SIZE) });
    if (debounced) params.set("search", debounced);
    if (status) params.set("status", status);
    if (belt) params.set("belt", belt);

    let cancelled = false;
    setLoading(true);
    api<List>(`/students?${params}`)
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
  }, [debounced, status, belt, page]);

  const totalPages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;
  const from = data && data.total > 0 ? (data.page - 1) * data.pageSize + 1 : 0;
  const to = data ? Math.min(data.page * data.pageSize, data.total) : 0;

  return (
    <section>
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold tracking-tight">Alunos</h1>
        <Link to="/alunos/novo" className="btn-primary">
          Novo aluno
        </Link>
      </div>

      <div className="mt-6 grid gap-3 sm:grid-cols-3">
        <input
          className="input"
          type="search"
          placeholder="Buscar por nome"
          aria-label="Buscar por nome"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select
          className="input"
          aria-label="Filtrar por situação"
          value={status}
          onChange={(e) => {
            setStatus(e.target.value as StudentStatus | "");
            setPage(1);
          }}
        >
          <option value="">Todas as situações</option>
          {(Object.keys(STATUS_LABEL) as StudentStatus[]).map((s) => (
            <option key={s} value={s}>
              {STATUS_LABEL[s]}
            </option>
          ))}
        </select>
        <select
          className="input"
          aria-label="Filtrar por faixa"
          value={belt}
          onChange={(e) => {
            setBelt(e.target.value as Belt | "");
            setPage(1);
          }}
        >
          <option value="">Todas as faixas</option>
          {(Object.keys(BELT_LABEL) as Belt[]).map((b) => (
            <option key={b} value={b}>
              {BELT_LABEL[b]}
            </option>
          ))}
        </select>
      </div>

      {error && (
        <p role="alert" className="mt-4 text-sm font-medium text-brand-red">
          {error}
        </p>
      )}

      <div className="mt-4 overflow-x-auto rounded-lg border border-neutral-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-neutral-200 bg-neutral-50 text-neutral-600">
            <tr>
              <th className="px-4 py-3 font-semibold">Nome</th>
              <th className="px-4 py-3 font-semibold">Idade</th>
              <th className="px-4 py-3 font-semibold">Faixa</th>
              <th className="px-4 py-3 font-semibold">Telefone</th>
              <th className="px-4 py-3 font-semibold">Situação</th>
            </tr>
          </thead>
          <tbody className={loading ? "opacity-60" : ""}>
            {data?.items.map((s) => (
              <tr
                key={s.id}
                className="cursor-pointer border-b border-neutral-100 last:border-0 hover:bg-neutral-50"
                onClick={() => navigate(`/alunos/${s.id}`)}
              >
                <td className="px-4 py-3 font-medium">
                  <Link to={`/alunos/${s.id}`} onClick={(e) => e.stopPropagation()} className="hover:underline">
                    {s.fullName}
                  </Link>
                </td>
                <td className="px-4 py-3">{s.age}</td>
                <td className="px-4 py-3">
                  <BeltBadge belt={s.belt} degrees={s.degrees} stripe={s.beltStripe} />
                </td>
                <td className="px-4 py-3">{s.phone ?? "—"}</td>
                <td className="px-4 py-3">
                  <StatusBadge status={s.status} />
                </td>
              </tr>
            ))}
            {data && data.items.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-neutral-500">
                  {debounced || status || belt ? "Nenhum aluno encontrado com esses filtros." : "Nenhum aluno cadastrado ainda."}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {data && data.total > 0 && (
        <div className="mt-4 flex items-center justify-between text-sm text-neutral-600">
          <span>
            {from}–{to} de {data.total}
          </span>
          <div className="flex gap-2">
            <button className="btn-secondary" disabled={page <= 1} onClick={() => setPage(page - 1)}>
              Anterior
            </button>
            <button className="btn-secondary" disabled={page >= totalPages} onClick={() => setPage(page + 1)}>
              Próxima
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
