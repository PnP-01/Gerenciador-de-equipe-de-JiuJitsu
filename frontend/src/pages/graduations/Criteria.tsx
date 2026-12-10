import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api, errorText } from "../../api/client";
import { BELT_LABEL, CATEGORY_LABEL, type AgeCategory, type Belt, type Criterion } from "../../api/types";

const BELTS_BY_CATEGORY: Record<AgeCategory, Belt[]> = {
  INFANTIL: ["BRANCA", "CINZA", "AMARELA", "LARANJA", "VERDE"],
  ADULTO: ["BRANCA", "AZUL", "ROXA", "MARROM", "PRETA"],
};

type Row = { attendances: string; months: string; status: string };
const key = (c: AgeCategory, b: Belt) => `${c}:${b}`;

export default function Criteria() {
  const [rows, setRows] = useState<Record<string, Row>>({});
  const [error, setError] = useState("");

  useEffect(() => {
    api<Criterion[]>("/graduations/criteria")
      .then((list) => {
        const next: Record<string, Row> = {};
        for (const c of list) next[key(c.category, c.belt)] = { attendances: String(c.minAttendances), months: String(c.minMonths), status: "" };
        setRows(next);
      })
      .catch((err) => setError(errorText(err)));
  }, []);

  const get = (c: AgeCategory, b: Belt): Row => rows[key(c, b)] ?? { attendances: "", months: "", status: "" };
  const patch = (c: AgeCategory, b: Belt, p: Partial<Row>) =>
    setRows((r) => ({ ...r, [key(c, b)]: { ...get(c, b), ...p } }));

  async function save(c: AgeCategory, b: Belt) {
    const r = get(c, b);
    patch(c, b, { status: "Salvando…" });
    try {
      await api("/graduations/criteria", {
        method: "PUT",
        body: { belt: b, category: c, minAttendances: Number(r.attendances || 0), minMonths: Number(r.months || 0) },
      });
      patch(c, b, { status: "Salvo" });
    } catch (err) {
      patch(c, b, { status: errorText(err) });
    }
  }

  return (
    <section>
      <Link to="/graduacoes" className="text-sm text-neutral-600 hover:underline">← Graduações</Link>
      <h1 className="mt-2 text-2xl font-extrabold tracking-tight">Critérios e metas</h1>
      <p className="mt-1 text-sm text-neutral-600">
        Meta para o aluno concluir cada faixa. Use 0 para ignorar um critério. Alunos com menos de 16 anos usam a tabela infantil.
        As presenças contam desde a última graduação.
      </p>
      {error && <p role="alert" className="mt-4 text-sm font-medium text-brand-red">{error}</p>}

      {(Object.keys(BELTS_BY_CATEGORY) as AgeCategory[]).map((cat) => (
        <div key={cat} className="mt-6 overflow-x-auto rounded-lg border border-neutral-200 bg-white">
          <h2 className="px-4 pt-4 font-bold">{CATEGORY_LABEL[cat]}</h2>
          <table className="mt-2 w-full text-left text-sm">
            <thead className="border-b border-neutral-200 bg-neutral-50 text-neutral-600">
              <tr>
                <th className="px-4 py-3 font-semibold">Faixa</th>
                <th className="px-4 py-3 font-semibold">Presenças mínimas</th>
                <th className="px-4 py-3 font-semibold">Meses mínimos</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody>
              {BELTS_BY_CATEGORY[cat].map((b) => {
                const r = get(cat, b);
                return (
                  <tr key={b} className="border-b border-neutral-100 last:border-0">
                    <td className="px-4 py-3 font-medium">{BELT_LABEL[b]}</td>
                    <td className="px-4 py-3">
                      <input aria-label={`Presenças mínimas, faixa ${BELT_LABEL[b]} ${CATEGORY_LABEL[cat]}`} type="number" min={0} className="input w-28" value={r.attendances} onChange={(e) => patch(cat, b, { attendances: e.target.value, status: "" })} />
                    </td>
                    <td className="px-4 py-3">
                      <input aria-label={`Meses mínimos, faixa ${BELT_LABEL[b]} ${CATEGORY_LABEL[cat]}`} type="number" min={0} className="input w-28" value={r.months} onChange={(e) => patch(cat, b, { months: e.target.value, status: "" })} />
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-right">
                      <span className="mr-3 text-xs text-neutral-500" role="status">{r.status}</span>
                      <button className="btn-secondary" onClick={() => save(cat, b)}>Salvar</button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ))}
    </section>
  );
}
