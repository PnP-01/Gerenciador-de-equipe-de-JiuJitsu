import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { api, errorText, fieldErrors } from "../../api/client";
import {
  BELT_LABEL,
  maxDegrees,
  STATUS_LABEL,
  STRIPE_LABEL,
  STRIPED_BELTS,
  type Belt,
  type Student,
  type StudentStatus,
  type Stripe,
} from "../../api/types";
import { Field } from "../../components/Field";
import { formatCpf, todayIso } from "../../utils/format";

interface FormState {
  fullName: string;
  birthDate: string;
  cpf: string;
  phone: string;
  whatsapp: string;
  email: string;
  joinedAt: string;
  belt: Belt;
  beltStripe: Stripe;
  degrees: string;
  lastGraduationAt: string;
  status: StudentStatus;
  notes: string;
  createAccess: boolean;
  accessEmail: string;
}

const EMPTY: FormState = {
  fullName: "",
  birthDate: "",
  cpf: "",
  phone: "",
  whatsapp: "",
  email: "",
  joinedAt: todayIso(),
  belt: "BRANCA",
  beltStripe: "NENHUMA",
  degrees: "0",
  lastGraduationAt: "",
  status: "ATIVO",
  notes: "",
  createAccess: false,
  accessEmail: "",
};

const blankToNull = (s: string) => (s.trim() === "" ? null : s.trim());

export default function StudentForm() {
  const { id } = useParams();
  const editing = Boolean(id);
  const navigate = useNavigate();
  const [form, setForm] = useState<FormState>(EMPTY);
  const [loading, setLoading] = useState(editing);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!id) return;
    api<Student>(`/students/${id}`)
      .then((s) =>
        setForm({
          ...EMPTY,
          fullName: s.fullName,
          birthDate: s.birthDate,
          cpf: s.cpf ? formatCpf(s.cpf) : "",
          phone: s.phone ?? "",
          whatsapp: s.whatsapp ?? "",
          email: s.email ?? "",
          joinedAt: s.joinedAt,
          belt: s.belt,
          beltStripe: s.beltStripe,
          degrees: String(s.degrees),
          lastGraduationAt: s.lastGraduationAt ?? "",
          status: s.status,
          notes: s.notes ?? "",
        }),
      )
      .catch((err) => setError(errorText(err)))
      .finally(() => setLoading(false));
  }, [id]);

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => setForm((f) => ({ ...f, [key]: value }));

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setErrors({});
    setSaving(true);

    const body = {
      fullName: form.fullName,
      birthDate: form.birthDate,
      cpf: blankToNull(form.cpf),
      phone: blankToNull(form.phone),
      whatsapp: blankToNull(form.whatsapp),
      email: blankToNull(form.email),
      joinedAt: form.joinedAt,
      // Na edição, faixa e graus só mudam pelo módulo de Graduações.
      ...(!editing
        ? { belt: form.belt, beltStripe: form.beltStripe, degrees: Number(form.degrees), lastGraduationAt: blankToNull(form.lastGraduationAt) }
        : {}),
      status: form.status,
      notes: blankToNull(form.notes),
      ...(!editing && form.createAccess
        ? { access: { email: form.accessEmail || form.email } }
        : {}),
    };

    try {
      const saved = editing
        ? await api<Student>(`/students/${id}`, { method: "PATCH", body })
        : await api<Student>("/students", { method: "POST", body });
      navigate(`/alunos/${saved.id}`);
    } catch (err) {
      setErrors(fieldErrors(err));
      setError(errorText(err));
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <p className="text-sm text-neutral-500">Carregando…</p>;

  return (
    <section className="max-w-3xl">
      <Link to={editing ? `/alunos/${id}` : "/alunos"} className="text-sm text-neutral-600 hover:underline">
        ← Voltar
      </Link>
      <h1 className="mt-2 text-2xl font-extrabold tracking-tight">{editing ? "Editar aluno" : "Novo aluno"}</h1>

      <form onSubmit={onSubmit} noValidate className="mt-6 space-y-6">
        <div className="grid gap-4 rounded-lg border border-neutral-200 bg-white p-6 sm:grid-cols-2">
          <Field label="Nome completo" htmlFor="fullName" error={errors.fullName} className="sm:col-span-2">
            <input id="fullName" className="input" value={form.fullName} onChange={(e) => set("fullName", e.target.value)} />
          </Field>
          <Field label="Data de nascimento" htmlFor="birthDate" error={errors.birthDate}>
            <input id="birthDate" type="date" className="input" value={form.birthDate} onChange={(e) => set("birthDate", e.target.value)} />
          </Field>
          <Field label="CPF (opcional)" htmlFor="cpf" error={errors.cpf}>
            <input id="cpf" inputMode="numeric" placeholder="000.000.000-00" className="input" value={form.cpf} onChange={(e) => set("cpf", e.target.value)} />
          </Field>
          <Field label="Telefone" htmlFor="phone" error={errors.phone}>
            <input id="phone" type="tel" className="input" value={form.phone} onChange={(e) => set("phone", e.target.value)} />
          </Field>
          <Field label="WhatsApp" htmlFor="whatsapp" error={errors.whatsapp}>
            <input id="whatsapp" type="tel" className="input" value={form.whatsapp} onChange={(e) => set("whatsapp", e.target.value)} />
          </Field>
          <Field label="E-mail" htmlFor="email" error={errors.email} className="sm:col-span-2">
            <input id="email" type="email" className="input" value={form.email} onChange={(e) => set("email", e.target.value)} />
          </Field>
        </div>

        <div className="grid gap-4 rounded-lg border border-neutral-200 bg-white p-6 sm:grid-cols-2">
          <Field label="Data de entrada na equipe" htmlFor="joinedAt" error={errors.joinedAt}>
            <input id="joinedAt" type="date" className="input" value={form.joinedAt} onChange={(e) => set("joinedAt", e.target.value)} />
          </Field>
          <Field label="Situação" htmlFor="status" error={errors.status}>
            <select id="status" className="input" value={form.status} onChange={(e) => set("status", e.target.value as StudentStatus)}>
              {(Object.keys(STATUS_LABEL) as StudentStatus[]).map((s) => (
                <option key={s} value={s}>
                  {STATUS_LABEL[s]}
                </option>
              ))}
            </select>
          </Field>
          {!editing ? (
            <>
          <Field label="Faixa atual" htmlFor="belt" error={errors.belt}>
            <select id="belt" className="input" value={form.belt} onChange={(e) => {
                const b = e.target.value as Belt;
                setForm((f) => ({
                  ...f,
                  belt: b,
                  beltStripe: STRIPED_BELTS.includes(b) ? f.beltStripe : "NENHUMA",
                  degrees: String(Math.min(Number(f.degrees), maxDegrees(b))),
                }));
              }}>
              {(Object.keys(BELT_LABEL) as Belt[]).map((b) => (
                <option key={b} value={b}>
                  {BELT_LABEL[b]}
                </option>
              ))}
            </select>
          </Field>
          {STRIPED_BELTS.includes(form.belt) && (
            <Field label="Listra" htmlFor="beltStripe" error={errors.beltStripe}>
              <select id="beltStripe" className="input" value={form.beltStripe} onChange={(e) => set("beltStripe", e.target.value as Stripe)}>
                {(Object.keys(STRIPE_LABEL) as Stripe[]).map((s) => (
                  <option key={s} value={s}>
                    {STRIPE_LABEL[s]}
                  </option>
                ))}
              </select>
            </Field>
          )}
          <Field label="Graus" htmlFor="degrees" error={errors.degrees}>
            <select id="degrees" className="input" value={form.degrees} onChange={(e) => set("degrees", e.target.value)}>
              {Array.from({ length: maxDegrees(form.belt) + 1 }, (_, n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Data da última graduação" htmlFor="lastGraduationAt" error={errors.lastGraduationAt} hint="Deixe em branco se não souber.">
            <input id="lastGraduationAt" type="date" className="input" value={form.lastGraduationAt} onChange={(e) => set("lastGraduationAt", e.target.value)} />
          </Field>
            </>
          ) : (
            <p className="rounded-md bg-neutral-50 p-3 text-sm text-neutral-600 sm:col-span-2">
              Faixa e graus são alterados em <Link to={`/graduacoes/${id}`} className="font-semibold underline">Graduações</Link>, para ficarem no histórico.
            </p>
          )}
          <Field label="Observações" htmlFor="notes" error={errors.notes} className="sm:col-span-2" hint="Visível somente para a equipe.">
            <textarea id="notes" rows={3} className="input" value={form.notes} onChange={(e) => set("notes", e.target.value)} />
          </Field>
        </div>

        {!editing && (
          <div className="rounded-lg border border-neutral-200 bg-white p-6">
            <label className="flex items-center gap-2 text-sm font-medium">
              <input type="checkbox" checked={form.createAccess} onChange={(e) => set("createAccess", e.target.checked)} />
              Criar acesso ao sistema para este aluno
            </label>
            {form.createAccess && (
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <Field label="E-mail de acesso" htmlFor="accessEmail" error={errors["access.email"]} hint="Se vazio, usa o e-mail do cadastro.">
                  <input id="accessEmail" type="email" className="input" value={form.accessEmail} onChange={(e) => set("accessEmail", e.target.value)} />
                </Field>
                <p className="self-end text-xs text-neutral-500">
                  A senha inicial é o nome completo do aluno, como cadastrado. Ele precisará trocá-la no primeiro acesso.
                </p>
              </div>
            )}
          </div>
        )}

        {error && (
          <p role="alert" className="text-sm font-medium text-brand-red">
            {error}
          </p>
        )}
        <div className="flex gap-2">
          <button className="btn-primary" disabled={saving}>
            {saving ? "Salvando…" : "Salvar"}
          </button>
          <Link to={editing ? `/alunos/${id}` : "/alunos"} className="btn-secondary">
            Cancelar
          </Link>
        </div>
      </form>
    </section>
  );
}
