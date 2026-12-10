import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { api, errorText, fieldErrors } from "../../api/client";
import type { MonthData, MonthItem, PaymentState } from "../../api/types";
import { Field } from "../../components/Field";
import { PaymentBadge } from "../../components/PaymentBadge";
import { useAuth } from "../../contexts/AuthContext";
import { currentMonth, formatDate, formatMoney, monthLabel, parseMoney, shiftMonth, todayIso } from "../../utils/format";

type Filter = "TODOS" | PaymentState;
const FILTERS: { value: Filter; label: string }[] = [
  { value: "TODOS", label: "Todos" },
  { value: "PENDENTE", label: "Pendentes" },
  { value: "ATRASADO", label: "Atrasados" },
  { value: "PAGO", label: "Pagos" },
];

function Card({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="rounded-lg border border-neutral-200 bg-white p-4">
      <p className="text-xs font-medium uppercase tracking-wide text-neutral-500">{label}</p>
      <p className="mt-1 text-xl font-extrabold">{value}</p>
      {hint && <p className="mt-0.5 text-xs text-neutral-500">{hint}</p>}
    </div>
  );
}

export default function MonthChecklist() {
  const { user } = useAuth();
  const isAdmin = user?.role === "ADMIN";

  const [month, setMonth] = useState(currentMonth());
  const [data, setData] = useState<MonthData | null>(null);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState<Filter>("TODOS");
  const [search, setSearch] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [editing, setEditing] = useState<MonthItem | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const load = useCallback(async (m: string) => {
    try {
      setData(await api<MonthData>(`/payments/month/${m}`));
      setError("");
    } catch (err) {
      setError(errorText(err));
    }
  }, []);
  useEffect(() => {
    load(month);
  }, [month, load]);

  async function toggle(item: MonthItem) {
    const paid = item.status !== "PAGO";
    if (!paid && !confirm(`Desmarcar o pagamento de ${item.fullName}?`)) return;
    setBusyId(item.studentId);
    setError("");
    try {
      await api(`/payments/month/${month}/students/${item.studentId}`, { method: "PUT", body: { paid } });
      await load(month);
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusyId(null);
    }
  }

  const shown = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (data?.items ?? []).filter(
      (i) => (filter === "TODOS" || i.status === filter) && (!q || i.fullName.toLowerCase().includes(q)),
    );
  }, [data, filter, search]);

  const s = data?.summary;

  return (
    <section>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold tracking-tight">Financeiro</h1>
        {isAdmin && (
          <button className="btn-secondary" onClick={() => setSettingsOpen(true)}>
            Valor e vencimento
          </button>
        )}
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-2">
        <button className="btn-secondary" aria-label="Mês anterior" onClick={() => setMonth(shiftMonth(month, -1))}>←</button>
        <input type="month" aria-label="Mês de referência" className="input w-44" value={month} onChange={(e) => e.target.value && setMonth(e.target.value)} />
        <button className="btn-secondary" aria-label="Próximo mês" onClick={() => setMonth(shiftMonth(month, 1))}>→</button>
        <p className="ml-2 text-lg font-bold first-letter:uppercase">{monthLabel(month)}</p>
      </div>

      {data && data.settings.monthlyFee === 0 && (
        <p role="alert" className="mt-4 rounded-md border border-brand-red bg-white p-3 text-sm font-medium text-brand-red">
          O valor da mensalidade ainda não foi definido.{" "}
          {isAdmin ? "Clique em “Valor e vencimento” para configurar." : "Peça ao administrador para configurar."}
        </p>
      )}
      {error && <p role="alert" className="mt-4 text-sm font-medium text-brand-red">{error}</p>}

      {s && (
        <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Card label="Previsto" value={formatMoney(s.expected)} hint={`${s.students} alunos`} />
          <Card label="Recebido" value={formatMoney(s.received)} hint={s.rate === null ? undefined : `${s.paid} pagos (${s.rate}%)`} />
          <Card label="Em aberto" value={formatMoney(s.open)} hint={`${s.pending + s.overdue} alunos`} />
          <Card label="Atrasados" value={String(s.overdue)} hint={s.overdue > 0 ? formatMoney(s.overdueAmount) : undefined} />
        </div>
      )}

      <div className="mt-6 flex flex-wrap items-center gap-2">
        {FILTERS.map((f) => (
          <button
            key={f.value}
            aria-pressed={filter === f.value}
            className={filter === f.value ? "btn-primary" : "btn-secondary"}
            onClick={() => setFilter(f.value)}
          >
            {f.label}
          </button>
        ))}
        <input className="input ml-auto sm:max-w-xs" type="search" placeholder="Buscar aluno" aria-label="Buscar aluno" value={search} onChange={(e) => setSearch(e.target.value)} />
      </div>

      <ul className="mt-4 overflow-hidden rounded-lg border border-neutral-200 bg-white">
        {shown.map((i) => {
          const paid = i.status === "PAGO";
          return (
            <li key={i.studentId} className={`flex flex-wrap items-center gap-3 border-b border-neutral-100 px-4 py-3 last:border-0 ${paid ? "bg-green-50" : ""}`}>
              <input
                type="checkbox"
                className="h-5 w-5 accent-[#C8102E]"
                aria-label={`Pagamento de ${i.fullName}`}
                checked={paid}
                disabled={busyId === i.studentId}
                onChange={() => toggle(i)}
              />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{i.fullName}</p>
                <p className="text-xs text-neutral-500">
                  Vence em {formatDate(i.dueDate)}
                  {paid && i.paidAt ? ` · pago em ${formatDate(i.paidAt)}` : ""}
                  {!paid && i.status === "ATRASADO" && i.contact ? ` · ${i.contact}` : ""}
                </p>
              </div>
              <span className="text-sm font-semibold">{formatMoney(i.amount)}</span>
              <PaymentBadge status={i.status} />
              <button className="btn-secondary" onClick={() => setEditing(i)}>Detalhes</button>
            </li>
          );
        })}
        {data && shown.length === 0 && (
          <li className="px-4 py-8 text-center text-sm text-neutral-500">
            {data.items.length === 0 ? "Nenhum aluno ativo neste mês." : "Nenhum aluno encontrado com esses filtros."}
          </li>
        )}
      </ul>

      {editing && (
        <DetailsModal
          item={editing}
          month={month}
          onClose={() => setEditing(null)}
          onSaved={async () => {
            setEditing(null);
            await load(month);
          }}
        />
      )}
      {settingsOpen && (
        <SettingsModal
          initial={data?.settings ?? { monthlyFee: 0, dueDay: 10 }}
          onClose={() => setSettingsOpen(false)}
          onSaved={async () => {
            setSettingsOpen(false);
            await load(month);
          }}
        />
      )}
    </section>
  );
}

function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" role="dialog" aria-modal="true" aria-label={title}>
      <div className="w-full max-w-md space-y-4 rounded-xl bg-white p-6">
        <div className="flex items-start justify-between gap-3">
          <h2 className="text-lg font-bold">{title}</h2>
          <button className="btn-secondary" onClick={onClose} aria-label="Fechar">✕</button>
        </div>
        {children}
      </div>
    </div>
  );
}

function DetailsModal({ item, month, onClose, onSaved }: { item: MonthItem; month: string; onClose: () => void; onSaved: () => void }) {
  const paid = item.status === "PAGO";
  const [amount, setAmount] = useState(String(item.amount).replace(".", ","));
  const [paidAt, setPaidAt] = useState(item.paidAt ?? todayIso());
  const [notes, setNotes] = useState(item.notes ?? "");
  const [error, setError] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  async function save(e: FormEvent) {
    e.preventDefault();
    setError("");
    setErrors({});
    const value = parseMoney(amount);
    if (value === null) return setErrors({ amount: "Informe um valor válido, como 150 ou 150,50" });
    setSaving(true);
    try {
      await api(`/payments/month/${month}/students/${item.studentId}`, {
        method: "PUT",
        body: { paid, paidAt: paid ? paidAt : null, amount: value, notes },
      });
      onSaved();
    } catch (err) {
      setErrors(fieldErrors(err));
      setError(errorText(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal title={item.fullName} onClose={onClose}>
      <form onSubmit={save} noValidate className="space-y-4">
        <p className="text-sm text-neutral-600">
          Vencimento em {formatDate(item.dueDate)} · <PaymentBadge status={item.status} />
        </p>
        <Field label="Valor (R$)" htmlFor="amount" error={errors.amount}>
          <input id="amount" inputMode="decimal" className="input" value={amount} onChange={(e) => setAmount(e.target.value)} />
        </Field>
        <Field label="Data do pagamento" htmlFor="paidAt" error={errors.paidAt} hint={paid ? undefined : "Marque o aluno como pago na lista para informar a data."}>
          <input id="paidAt" type="date" className="input" value={paidAt} max={todayIso()} disabled={!paid} onChange={(e) => setPaidAt(e.target.value)} />
        </Field>
        <Field label="Observações" htmlFor="notes" error={errors.notes}>
          <textarea id="notes" rows={3} className="input" value={notes} onChange={(e) => setNotes(e.target.value)} />
        </Field>
        {error && Object.keys(errors).length === 0 && <p role="alert" className="text-sm font-medium text-brand-red">{error}</p>}
        <div className="flex items-center justify-between gap-2">
          <Link to={`/financeiro/aluno/${item.studentId}`} className="text-sm underline">Ver histórico do aluno</Link>
          <div className="flex gap-2">
            <button type="button" className="btn-secondary" onClick={onClose}>Cancelar</button>
            <button className="btn-primary" disabled={saving}>{saving ? "Salvando…" : "Salvar"}</button>
          </div>
        </div>
      </form>
    </Modal>
  );
}

function SettingsModal({ initial, onClose, onSaved }: { initial: { monthlyFee: number; dueDay: number }; onClose: () => void; onSaved: () => void }) {
  const [fee, setFee] = useState(initial.monthlyFee ? String(initial.monthlyFee).replace(".", ",") : "");
  const [dueDay, setDueDay] = useState(String(initial.dueDay));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function save(e: FormEvent) {
    e.preventDefault();
    setError("");
    setErrors({});
    const value = parseMoney(fee);
    if (value === null) return setErrors({ monthlyFee: "Informe um valor válido, como 150 ou 150,50" });
    setSaving(true);
    try {
      await api("/payments/settings", { method: "PUT", body: { monthlyFee: value, dueDay: Number(dueDay) } });
      onSaved();
    } catch (err) {
      setErrors(fieldErrors(err));
      setError(errorText(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal title="Valor e vencimento" onClose={onClose}>
      <form onSubmit={save} noValidate className="space-y-4">
        <Field label="Valor da mensalidade (R$)" htmlFor="fee" error={errors.monthlyFee} hint="Vale para todos os alunos. Mensalidades já marcadas mantêm o valor que tinham.">
          <input id="fee" inputMode="decimal" className="input" value={fee} onChange={(e) => setFee(e.target.value)} />
        </Field>
        <Field label="Dia de vencimento" htmlFor="dueDay" error={errors.dueDay} hint="Em meses mais curtos, vence no último dia do mês.">
          <input id="dueDay" type="number" min={1} max={31} className="input w-28" value={dueDay} onChange={(e) => setDueDay(e.target.value)} />
        </Field>
        {error && Object.keys(errors).length === 0 && <p role="alert" className="text-sm font-medium text-brand-red">{error}</p>}
        <div className="flex justify-end gap-2">
          <button type="button" className="btn-secondary" onClick={onClose}>Cancelar</button>
          <button className="btn-primary" disabled={saving}>{saving ? "Salvando…" : "Salvar"}</button>
        </div>
      </form>
    </Modal>
  );
}
