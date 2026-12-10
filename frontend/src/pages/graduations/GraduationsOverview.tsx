import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api, errorText } from "../../api/client";
import type { OverviewItem } from "../../api/types";
import { BeltBadge } from "../../components/StudentBadges";

export default function GraduationsOverview() {
  const navigate = useNavigate();
  const [items, setItems] = useState<OverviewItem[] | null>(null);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");

  useEffect(() => {
    api<OverviewItem[]>("/graduations/overview")
      .then(setItems)
      .catch((err) => setError(errorText(err)));
  }, []);

  const shown = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (items ?? []).filter((i) => !q || i.fullName.toLowerCase().includes(q));
  }, [items, search]);

  return (
    <section>
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold tracking-tight">Graduações</h1>
        <Link to="/graduacoes/criterios" className="btn-secondary">Critérios e metas</Link>
      </div>
      <p className="mt-1 text-sm text-neutral-600">Alunos ativos. Quem já atingiu a meta aparece primeiro; a decisão de graduar é sua.</p>

      <input
        className="input mt-6 sm:max-w-xs"
        type="search"
        placeholder="Buscar por nome"
        aria-label="Buscar por nome"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />

      {error && <p role="alert" className="mt-4 text-sm font-medium text-brand-red">{error}</p>}

      <div className="mt-4 overflow-x-auto rounded-lg border border-neutral-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-neutral-200 bg-neutral-50 text-neutral-600">
            <tr>
              <th className="px-4 py-3 font-semibold">Aluno</th>
              <th className="px-4 py-3 font-semibold">Faixa</th>
              <th className="px-4 py-3 font-semibold">Presenças</th>
              <th className="px-4 py-3 font-semibold">Tempo na faixa</th>
              <th className="px-4 py-3 font-semibold">Progresso</th>
            </tr>
          </thead>
          <tbody>
            {shown.map((i) => {
              const p = i.progress;
              return (
                <tr
                  key={i.studentId}
                  className="cursor-pointer border-b border-neutral-100 last:border-0 hover:bg-neutral-50"
                  onClick={() => navigate(`/graduacoes/${i.studentId}`)}
                >
                  <td className="px-4 py-3 font-medium">
                    <Link to={`/graduacoes/${i.studentId}`} onClick={(e) => e.stopPropagation()} className="hover:underline">
                      {i.fullName}
                    </Link>
                  </td>
                  <td className="px-4 py-3"><BeltBadge belt={i.belt} degrees={i.degrees} stripe={i.beltStripe} /></td>
                  <td className="px-4 py-3">{p.targetAttendances !== null ? `${p.attendances} / ${p.targetAttendances}` : p.attendances}</td>
                  <td className="px-4 py-3">{p.targetMonths !== null ? `${p.monthsInBelt} / ${p.targetMonths} meses` : `${p.monthsInBelt} meses`}</td>
                  <td className="px-4 py-3">
                    {p.progress === null ? (
                      <span className="text-xs text-neutral-500">Sem meta</span>
                    ) : (
                      <div className="flex items-center gap-2">
                        <div className="h-2 w-24 overflow-hidden rounded-full bg-neutral-200">
                          <div className="h-full bg-brand-red" style={{ width: `${p.progress}%` }} />
                        </div>
                        <span className="font-semibold">{p.progress}%</span>
                        {p.eligible && <span className="badge bg-green-100 text-green-800">Meta atingida</span>}
                      </div>
                    )}
                  </td>
                </tr>
              );
            })}
            {items && shown.length === 0 && (
              <tr><td colSpan={5} className="px-4 py-8 text-center text-neutral-500">Nenhum aluno ativo encontrado.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
