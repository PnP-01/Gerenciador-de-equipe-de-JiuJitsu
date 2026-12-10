import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { api, downloadPdf, errorText, fieldErrors } from "../../api/client";
import {
  BELT_LABEL,
  beltLabel,
  CATEGORY_LABEL,
  maxDegrees,
  STRIPE_LABEL,
  STRIPED_BELTS,
  type Belt,
  type GraduationData,
  type Progress,
  type Stripe,
} from "../../api/types";
import { BeltBar } from "../../components/BeltBar";
import { Field } from "../../components/Field";
import { BeltBadge } from "../../components/StudentBadges";
import { formatDate, todayIso } from "../../utils/format";

const grauText = (n: number) => (n > 0 ? ` · ${n} ${n === 1 ? "grau" : "graus"}` : "");

function ProgressCard({ p }: { p: Progress }) {
  if (!p.criteriaConfigured) {
    return (
      <div className="rounded-lg border border-dashed border-neutral-300 bg-white p-6 text-sm text-neutral-600">
        Ainda não há meta configurada para esta faixa ({CATEGORY_LABEL[p.category].toLowerCase()}). A equipe define as metas em Graduações → Critérios.
      </div>
    );
  }
  return (
    <div className="rounded-lg border border-neutral-200 bg-white p-6">
      <div className="flex items-baseline justify-between">
        <h2 className="font-bold">Progresso para a próxima graduação</h2>
        <span className="text-2xl font-extrabold">{p.progress}%</span>
      </div>
      <div
        className="mt-3 h-3 overflow-hidden rounded-full bg-neutral-200"
        role="progressbar"
        aria-valuenow={p.progress ?? 0}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div className="h-full bg-brand-red" style={{ width: `${p.progress ?? 0}%` }} />
      </div>

      <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
        {p.targetAttendances !== null && (
          <div>
            <dt className="text-neutral-500">Presenças acumuladas</dt>
            <dd className="font-semibold">
              {p.attendances} de {p.targetAttendances}
              {p.missingAttendances! > 0 ? ` (faltam ${p.missingAttendances})` : " (meta atingida)"}
            </dd>
          </div>
        )}
        {p.targetMonths !== null && (
          <div>
            <dt className="text-neutral-500">Tempo na faixa</dt>
            <dd className="font-semibold">
              {p.monthsInBelt} de {p.targetMonths} meses
              {p.missingMonths! > 0 ? ` (faltam ${p.missingMonths})` : " (meta atingida)"}
            </dd>
          </div>
        )}
      </dl>
      <p className="mt-4 text-xs text-neutral-500">
        Contado desde {formatDate(p.since)}. Atingir a meta não muda a faixa sozinho: a decisão final é do professor.
      </p>
    </div>
  );
}

export function GraduationDetail({ studentId, canRegister, showBack }: { studentId: string; canRegister: boolean; showBack: boolean }) {
  const [data, setData] = useState<GraduationData | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();

  const [toBelt, setToBelt] = useState<Belt>("BRANCA");
  const [toDegrees, setToDegrees] = useState("0");
  const [toStripe, setToStripe] = useState<Stripe>("NENHUMA");
  const [date, setDate] = useState(todayIso());
  const [notes, setNotes] = useState("");
  const [formError, setFormError] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});

  const load = useCallback(async () => {
    try {
      const d = await api<GraduationData>(`/graduations/students/${studentId}`);
      setData(d);
      setToBelt(d.student.belt);
      setToStripe(d.student.beltStripe);
      setToDegrees(String(Math.min(d.student.degrees + 1, maxDegrees(d.student.belt))));
      setError("");
    } catch (err) {
      setError(errorText(err));
    }
  }, [studentId]);
  useEffect(() => {
    load();
  }, [load]);

  async function certificate(path: string) {
    setError("");
    try {
      await downloadPdf(path);
    } catch (err) {
      setError(errorText(err));
    }
  }

  async function register(e: FormEvent) {
    e.preventDefault();
    if (!data) return;
    const label = `${beltLabel(toBelt, toStripe)}${grauText(Number(toDegrees))}`;
    if (!confirm(`Registrar a graduação de ${data.student.fullName} para a faixa ${label} em ${formatDate(date)}?`)) return;
    setBusy(true);
    setFormError("");
    setErrors({});
    try {
      await api(`/graduations/students/${studentId}`, {
        method: "POST",
        body: { toBelt, toDegrees: Number(toDegrees), toStripe, date, notes },
      });
      // Depois de registrar, volta para a lista de graduações.
      navigate("/graduacoes");
    } catch (err) {
      setErrors(fieldErrors(err));
      setFormError(errorText(err));
    } finally {
      setBusy(false);
    }
  }

  if (error && !data) return <p role="alert" className="text-sm font-medium text-brand-red">{error}</p>;
  if (!data) return <p className="text-sm text-neutral-500">Carregando…</p>;
  const { student, progress, history } = data;

  return (
    <section>
      {showBack && (
        <Link to="/graduacoes" className="text-sm text-neutral-600 hover:underline">
          ← Graduações
        </Link>
      )}
      <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">{student.fullName}</h1>
          <div className="mt-2 flex items-center gap-3">
            <BeltBar belt={student.belt} degrees={student.degrees} stripe={student.beltStripe} width={140} />
            <span className="text-sm font-semibold">
              {beltLabel(student.belt, student.beltStripe)}
              {grauText(student.degrees)}
            </span>
          </div>
        </div>
        <button className="btn-primary" onClick={() => certificate(`/graduations/students/${student.id}/certificate`)}>
          Emitir certificado da faixa atual
        </button>
      </div>

      {error && <p role="alert" className="mt-4 text-sm font-medium text-brand-red">{error}</p>}

      <div className="mt-6 space-y-6">
        <ProgressCard p={progress} />

        {canRegister && (
          <form onSubmit={register} noValidate className="grid gap-4 rounded-lg border border-neutral-200 bg-white p-6 sm:grid-cols-3">
            <h2 className="font-bold sm:col-span-3">Registrar graduação</h2>
            <Field label="Faixa" htmlFor="toBelt" error={errors.toBelt}>
              <select
                id="toBelt"
                className="input"
                value={toBelt}
                onChange={(e) => {
                  const b = e.target.value as Belt;
                  setToBelt(b);
                  setToStripe(b === student.belt && STRIPED_BELTS.includes(b) ? student.beltStripe : "NENHUMA");
                  setToDegrees(String(b === student.belt ? Math.min(student.degrees + 1, maxDegrees(b)) : 0));
                }}
              >
                {(Object.keys(BELT_LABEL) as Belt[]).map((b) => (
                  <option key={b} value={b}>{BELT_LABEL[b]}</option>
                ))}
              </select>
            </Field>
            {STRIPED_BELTS.includes(toBelt) && (
              <Field label="Listra" htmlFor="toStripe" error={errors.toStripe}>
                <select id="toStripe" className="input" value={toStripe} onChange={(e) => setToStripe(e.target.value as Stripe)}>
                  {(Object.keys(STRIPE_LABEL) as Stripe[]).map((s) => (
                    <option key={s} value={s}>{STRIPE_LABEL[s]}</option>
                  ))}
                </select>
              </Field>
            )}
            <Field label="Graus" htmlFor="toDegrees" error={errors.toDegrees}>
              <select id="toDegrees" className="input" value={toDegrees} onChange={(e) => setToDegrees(e.target.value)}>
                {Array.from({ length: maxDegrees(toBelt) + 1 }, (_, n) => (
                  <option key={n} value={n}>{n}</option>
                ))}
              </select>
            </Field>
            <Field label="Data da graduação" htmlFor="date" error={errors.date}>
              <input id="date" type="date" className="input" value={date} onChange={(e) => setDate(e.target.value)} />
            </Field>
            <Field label="Observações (opcional)" htmlFor="notes" error={errors.notes} className="sm:col-span-3">
              <input id="notes" className="input" value={notes} onChange={(e) => setNotes(e.target.value)} />
            </Field>
            {formError && Object.keys(errors).length === 0 && (
              <p role="alert" className="text-sm font-medium text-brand-red sm:col-span-3">{formError}</p>
            )}
            <div className="sm:col-span-3">
              <button className="btn-primary" disabled={busy}>{busy ? "Registrando…" : "Registrar graduação"}</button>
            </div>
          </form>
        )}

        <div className="overflow-x-auto rounded-lg border border-neutral-200 bg-white">
          <h2 className="px-4 pt-4 font-bold">Histórico de faixas</h2>
          <table className="mt-2 w-full text-left text-sm">
            <thead className="border-b border-neutral-200 bg-neutral-50 text-neutral-600">
              <tr>
                <th className="px-4 py-3 font-semibold">Data</th>
                <th className="px-4 py-3 font-semibold">Graduação</th>
                <th className="px-4 py-3 font-semibold">Registrada por</th>
                {canRegister && <th className="px-4 py-3 font-semibold">Observações</th>}
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody>
              {history.map((h) => (
                <tr key={h.id} className="border-b border-neutral-100 last:border-0">
                  <td className="whitespace-nowrap px-4 py-3">{formatDate(h.date)}</td>
                  <td className="px-4 py-3">
                    <BeltBadge belt={h.toBelt} degrees={h.toDegrees} stripe={h.toStripe} />
                    {h.fromBelt && <span className="ml-2 text-xs text-neutral-500">antes: {beltLabel(h.fromBelt, h.fromStripe)}{grauText(h.fromDegrees)}</span>}
                  </td>
                  <td className="px-4 py-3">{h.registeredBy}</td>
                  {canRegister && <td className="px-4 py-3 text-neutral-600">{h.notes ?? "—"}</td>}
                  <td className="whitespace-nowrap px-4 py-3 text-right">
                    <button className="btn-secondary" onClick={() => certificate(`/graduations/history/${h.id}/certificate`)}>
                      Certificado
                    </button>
                  </td>
                </tr>
              ))}
              {history.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-4 py-6 text-center text-neutral-500">
                    Nenhuma graduação registrada ainda. O certificado da faixa atual continua disponível.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}

// Rota /graduacoes/:studentId (equipe).
export default function GraduationStudentPage() {
  const { studentId } = useParams();
  return <GraduationDetail studentId={studentId!} canRegister showBack />;
}
