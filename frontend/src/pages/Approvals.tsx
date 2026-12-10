import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api, errorText } from "../api/client";
import { REQUEST_FIELD_LABEL, REQUEST_STATUS_LABEL, type ApprovalItem, type RequestStatus } from "../api/types";
import { formatDate, formatRequestValue } from "../utils/format";

type Filter = RequestStatus | "TODAS";
const FILTERS: { value: Filter; label: string }[] = [
  { value: "PENDENTE", label: "Pendentes" },
  { value: "APROVADA", label: "Aprovadas" },
  { value: "REJEITADA", label: "Rejeitadas" },
  { value: "TODAS", label: "Todas" },
];
const STATUS_CLASS: Record<RequestStatus, string> = {
  PENDENTE: "bg-amber-100 text-amber-800",
  APROVADA: "bg-green-100 text-green-800",
  REJEITADA: "bg-red-100 text-brand-red-dark",
};

export default function Approvals() {
  const [filter, setFilter] = useState<Filter>("PENDENTE");
  const [items, setItems] = useState<ApprovalItem[] | null>(null);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async (f: Filter) => {
    try {
      setItems(await api<ApprovalItem[]>(`/approvals?status=${f}`));
      setError("");
    } catch (err) {
      setError(errorText(err));
    }
  }, []);
  useEffect(() => {
    load(filter);
  }, [filter, load]);

  async function decide(item: ApprovalItem, action: "approve" | "reject") {
    const what = REQUEST_FIELD_LABEL[item.field] ?? item.field;
    const question =
      action === "approve"
        ? `Aprovar a alteração de ${what} de ${item.studentName}? O cadastro será atualizado.`
        : `Rejeitar a alteração de ${what} de ${item.studentName}?`;
    if (!confirm(question)) return;
    setBusyId(item.id);
    setError("");
    try {
      await api(`/approvals/${item.id}/${action}`, { method: "POST" });
      await load(filter);
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusyId(null);
    }
  }

  return (
    <section>
      <h1 className="text-2xl font-extrabold tracking-tight">Aprovações</h1>
      <p className="mt-1 text-sm text-neutral-600">Alterações de nome, CPF e data de nascimento pedidas pelos alunos.</p>

      <div className="mt-6 flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <button key={f.value} aria-pressed={filter === f.value} className={filter === f.value ? "btn-primary" : "btn-secondary"} onClick={() => setFilter(f.value)}>
            {f.label}
          </button>
        ))}
      </div>

      {error && <p role="alert" className="mt-4 text-sm font-medium text-brand-red">{error}</p>}

      <ul className="mt-4 overflow-hidden rounded-lg border border-neutral-200 bg-white">
        {items?.map((i) => (
          <li key={i.id} className="flex flex-wrap items-center gap-3 border-b border-neutral-100 px-4 py-4 last:border-0">
            <div className="min-w-0 flex-1">
              <p className="text-sm">
                <Link to={`/alunos/${i.studentId}`} className="font-semibold hover:underline">{i.studentName}</Link>
                <span className="text-neutral-500"> quer alterar </span>
                <strong>{REQUEST_FIELD_LABEL[i.field] ?? i.field}</strong>
              </p>
              <p className="mt-1 text-sm">
                <span className="text-neutral-500">{formatRequestValue(i.field, i.oldValue)}</span>
                <span aria-label="para"> → </span>
                <span className="font-semibold">{formatRequestValue(i.field, i.newValue)}</span>
              </p>
              <p className="mt-1 text-xs text-neutral-500">
                Pedido em {formatDate(i.requestedAt.slice(0, 10))}
                {i.reviewedBy && i.reviewedAt ? ` · analisado por ${i.reviewedBy} em ${formatDate(i.reviewedAt.slice(0, 10))}` : ""}
              </p>
            </div>
            {i.status === "PENDENTE" ? (
              <div className="flex gap-2">
                <button className="btn-primary" disabled={busyId === i.id} onClick={() => decide(i, "approve")}>Aprovar</button>
                <button className="btn-danger" disabled={busyId === i.id} onClick={() => decide(i, "reject")}>Rejeitar</button>
              </div>
            ) : (
              <span className={`badge ${STATUS_CLASS[i.status]}`}>{REQUEST_STATUS_LABEL[i.status]}</span>
            )}
          </li>
        ))}
        {items && items.length === 0 && (
          <li className="px-4 py-8 text-center text-sm text-neutral-500">
            {filter === "PENDENTE" ? "Nenhuma solicitação pendente." : "Nenhuma solicitação encontrada."}
          </li>
        )}
      </ul>
    </section>
  );
}
