import { useCallback, useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { api, errorText, fieldErrors, uploadPhoto } from "../api/client";
import {
  REQUEST_FIELD_LABEL,
  REQUEST_STATUS_LABEL,
  ROLE_LABEL,
  type AccountProfile,
  type RequestStatus,
} from "../api/types";
import { Avatar } from "../components/Avatar";
import { Field } from "../components/Field";
import { useAuth } from "../contexts/AuthContext";
import { formatCpf, formatDate, formatRequestValue } from "../utils/format";
import { resizeToJpeg } from "../utils/image";

const blankToNull = (s: string) => (s.trim() === "" ? null : s.trim());
const card = "rounded-lg border border-neutral-200 bg-white p-6";

type Msg = { ok: boolean; text: string } | null;
const Message = ({ msg }: { msg: Msg }) =>
  msg && (
    <p role="alert" className={`text-sm font-medium ${msg.ok ? "text-green-700" : "text-brand-red"}`}>
      {msg.text}
    </p>
  );

// ---------- foto ----------
function PhotoCard({ profile, onChanged }: { profile: AccountProfile; onChanged: () => Promise<void> }) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<Msg>(null);

  async function onFile(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setBusy(true);
    setMsg(null);
    try {
      if (!/^image\/(png|jpeg|webp)$/.test(file.type)) throw new Error("Use uma imagem PNG, JPEG ou WebP.");
      await uploadPhoto(await resizeToJpeg(file));
      await onChanged();
      setMsg({ ok: true, text: "Foto atualizada." });
    } catch (err) {
      setMsg({ ok: false, text: err instanceof Error ? err.message : "Não foi possível enviar a foto." });
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    setBusy(true);
    setMsg(null);
    try {
      await api("/account/photo", { method: "DELETE" });
      await onChanged();
      setMsg({ ok: true, text: "Foto removida." });
    } catch (err) {
      setMsg({ ok: false, text: errorText(err) });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={`${card} flex flex-wrap items-center gap-5`}>
      <Avatar url={profile.photoUrl} name={profile.name} size={88} />
      <div className="space-y-2">
        <h2 className="font-bold">Foto de perfil</h2>
        <p className="text-xs text-neutral-500">PNG, JPEG ou WebP. A imagem é reduzida automaticamente.</p>
        <div className="flex flex-wrap gap-2">
          <input ref={input} type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" id="photo-file" onChange={onFile} />
          <label htmlFor="photo-file" className={`btn-secondary cursor-pointer ${busy ? "pointer-events-none opacity-60" : ""}`}>
            {busy ? "Enviando…" : profile.photoUrl ? "Trocar foto" : "Escolher foto"}
          </label>
          {profile.photoUrl && (
            <button className="btn-danger" disabled={busy} onClick={remove}>
              Remover
            </button>
          )}
        </div>
        <Message msg={msg} />
      </div>
    </div>
  );
}

// ---------- dados pessoais ----------
const toForm = (p: AccountProfile) => ({
  name: p.name,
  email: p.email ?? "",
  phone: p.phone ?? "",
  whatsapp: p.whatsapp ?? "",
  cpf: p.cpf ? formatCpf(p.cpf) : "",
  birthDate: p.birthDate ?? "",
  currentPassword: "",
});

const STATUS_CLASS: Record<RequestStatus, string> = {
  PENDENTE: "bg-amber-100 text-amber-800",
  APROVADA: "bg-green-100 text-green-800",
  REJEITADA: "bg-red-100 text-brand-red-dark",
};

function ProfileCard({ profile, onSaved, onReload }: { profile: AccountProfile; onSaved: (p: AccountProfile) => Promise<void>; onReload: () => Promise<void> }) {
  const isStudent = profile.role === "ALUNO";
  const [form, setForm] = useState(() => toForm(profile));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState<Msg>(null);
  const [saving, setSaving] = useState(false);
  useEffect(() => setForm(toForm(profile)), [profile]);

  const set = (k: keyof ReturnType<typeof toForm>, v: string) => setForm((f) => ({ ...f, [k]: v }));
  const emailChanged = !isStudent && form.email.trim().toLowerCase() !== profile.loginEmail;
  const approvalHint = isStudent ? "Alteração precisa de aprovação do professor." : undefined;

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setMsg(null);
    setErrors({});
    setSaving(true);
    const body = isStudent
      ? {
          name: form.name,
          cpf: blankToNull(form.cpf),
          birthDate: form.birthDate,
          phone: blankToNull(form.phone),
          whatsapp: blankToNull(form.whatsapp),
          email: blankToNull(form.email),
        }
      : {
          name: form.name,
          email: form.email,
          phone: blankToNull(form.phone),
          whatsapp: blankToNull(form.whatsapp),
          cpf: blankToNull(form.cpf),
          ...(emailChanged ? { currentPassword: form.currentPassword } : {}),
        };
    try {
      const res = await api<{ requested: string[]; profile: AccountProfile }>("/account", { method: "PATCH", body });
      await onSaved(res.profile);
      const labels = res.requested.map((f) => REQUEST_FIELD_LABEL[f]).join(", ");
      setMsg({
        ok: true,
        text: res.requested.length ? `Dados salvos. Enviamos para aprovação: ${labels}.` : "Dados salvos.",
      });
    } catch (err) {
      setErrors(fieldErrors(err));
      setMsg({ ok: false, text: errorText(err) });
    } finally {
      setSaving(false);
    }
  }

  async function cancel(id: string) {
    try {
      await api(`/account/requests/${id}`, { method: "DELETE" });
      await onReload();
    } catch (err) {
      setMsg({ ok: false, text: errorText(err) });
    }
  }

  if (!profile.linked) {
    return <div className={card}><p className="text-sm text-neutral-600">Seu cadastro de aluno ainda não foi vinculado ao seu acesso. Fale com o professor.</p></div>;
  }

  return (
    <div className="space-y-6">
      <form onSubmit={onSubmit} noValidate className={`${card} grid gap-4 sm:grid-cols-2`}>
        <h2 className="font-bold sm:col-span-2">Dados pessoais</h2>
        <Field label="Nome completo" htmlFor="acc-name" error={errors.name} hint={approvalHint} className="sm:col-span-2">
          <input id="acc-name" className="input" value={form.name} onChange={(e) => set("name", e.target.value)} />
        </Field>
        <Field label={isStudent ? "E-mail de contato" : "E-mail de login"} htmlFor="acc-email" error={errors.email}>
          <input id="acc-email" type="email" className="input" value={form.email} onChange={(e) => set("email", e.target.value)} />
        </Field>
        <Field label="CPF" htmlFor="acc-cpf" error={errors.cpf} hint={approvalHint}>
          <input id="acc-cpf" inputMode="numeric" placeholder="000.000.000-00" className="input" value={form.cpf} onChange={(e) => set("cpf", e.target.value)} />
        </Field>
        <Field label="Telefone" htmlFor="acc-phone" error={errors.phone}>
          <input id="acc-phone" type="tel" className="input" value={form.phone} onChange={(e) => set("phone", e.target.value)} />
        </Field>
        <Field label="WhatsApp" htmlFor="acc-whats" error={errors.whatsapp}>
          <input id="acc-whats" type="tel" className="input" value={form.whatsapp} onChange={(e) => set("whatsapp", e.target.value)} />
        </Field>
        {isStudent && (
          <Field label="Data de nascimento" htmlFor="acc-birth" error={errors.birthDate} hint={approvalHint}>
            <input id="acc-birth" type="date" className="input" value={form.birthDate} onChange={(e) => set("birthDate", e.target.value)} />
          </Field>
        )}
        {isStudent && (
          <p className="self-end text-xs text-neutral-500">E-mail de login: {profile.loginEmail}. Para trocá-lo, fale com o professor.</p>
        )}
        {emailChanged && (
          <Field label="Senha atual" htmlFor="acc-curpass" error={errors.currentPassword} hint="Necessária para trocar o e-mail de login." className="sm:col-span-2">
            <input id="acc-curpass" type="password" autoComplete="current-password" className="input" value={form.currentPassword} onChange={(e) => set("currentPassword", e.target.value)} />
          </Field>
        )}
        <div className="space-y-2 sm:col-span-2">
          <Message msg={msg} />
          <button className="btn-primary" disabled={saving}>{saving ? "Salvando…" : "Salvar dados"}</button>
        </div>
      </form>

      {isStudent && profile.requests.length > 0 && (
        <div className={card}>
          <h2 className="font-bold">Minhas solicitações</h2>
          <ul className="mt-3 divide-y divide-neutral-100 text-sm">
            {profile.requests.map((r) => (
              <li key={r.id} className="flex flex-wrap items-center gap-3 py-2">
                <div className="min-w-0 flex-1">
                  <p className="font-medium">{REQUEST_FIELD_LABEL[r.field] ?? r.field}</p>
                  <p className="text-xs text-neutral-500">
                    {formatRequestValue(r.field, r.oldValue)} → {formatRequestValue(r.field, r.newValue)} · {formatDate(r.requestedAt.slice(0, 10))}
                  </p>
                </div>
                <span className={`badge ${STATUS_CLASS[r.status]}`}>{REQUEST_STATUS_LABEL[r.status]}</span>
                {r.status === "PENDENTE" && <button className="btn-secondary" onClick={() => cancel(r.id)}>Cancelar</button>}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

// ---------- senha ----------
function PasswordCard({ mustChange }: { mustChange: boolean }) {
  const { refresh } = useAuth();
  const navigate = useNavigate();
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [msg, setMsg] = useState<Msg>(null);
  const [saving, setSaving] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (next !== confirm) return setMsg({ ok: false, text: "A confirmação não é igual à nova senha." });
    setSaving(true);
    try {
      await api("/auth/change-password", { method: "POST", body: { currentPassword: current, newPassword: next } });
      setCurrent("");
      setNext("");
      setConfirm("");
      setMsg({ ok: true, text: "Senha alterada." });
      if (mustChange) {
        await refresh();
        navigate("/", { replace: true });
      }
    } catch (err) {
      setMsg({ ok: false, text: errorText(err) });
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className={`${card} space-y-4`}>
      <h2 className="font-bold">Alterar senha</h2>
      <div>
        <label htmlFor="cur" className="label">Senha atual</label>
        <input id="cur" type="password" autoComplete="current-password" className="input" value={current} onChange={(e) => setCurrent(e.target.value)} />
      </div>
      <div>
        <label htmlFor="new" className="label">Nova senha (mínimo de 8 caracteres)</label>
        <input id="new" type="password" autoComplete="new-password" className="input" value={next} onChange={(e) => setNext(e.target.value)} />
      </div>
      <div>
        <label htmlFor="conf" className="label">Repita a nova senha</label>
        <input id="conf" type="password" autoComplete="new-password" className="input" value={confirm} onChange={(e) => setConfirm(e.target.value)} />
      </div>
      <Message msg={msg} />
      <button className="btn-primary" disabled={saving}>{saving ? "Salvando…" : "Salvar senha"}</button>
    </form>
  );
}

// ---------- página ----------
export default function Account() {
  const { user, refresh } = useAuth();
  const mustChange = user?.mustChangePassword ?? false;
  const [profile, setProfile] = useState<AccountProfile | null>(null);
  const [error, setError] = useState("");

  const reload = useCallback(async () => {
    try {
      setProfile(await api<AccountProfile>("/account"));
      setError("");
    } catch (err) {
      setError(errorText(err));
    }
  }, []);
  useEffect(() => {
    if (!mustChange) reload();
  }, [mustChange, reload]);

  // Atualiza também o nome e a foto mostrados no topo.
  const changed = async () => {
    await reload();
    await refresh();
  };

  return (
    <section className="max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight">Minha conta</h1>
        {user && <p className="mt-1 text-sm text-neutral-600">{user.email} · {ROLE_LABEL[user.role]}</p>}
      </div>

      {mustChange && (
        <p role="alert" className="rounded-md border border-brand-red bg-white p-3 text-sm font-medium text-brand-red">
          Por segurança, troque sua senha provisória para continuar. Sua senha atual é o seu nome completo, exatamente como está no cadastro.
        </p>
      )}
      {error && <p role="alert" className="text-sm font-medium text-brand-red">{error}</p>}

      {!mustChange && profile && (
        <>
          <PhotoCard profile={profile} onChanged={changed} />
          <ProfileCard profile={profile} onSaved={async (p) => { setProfile(p); await refresh(); }} onReload={reload} />
        </>
      )}
      <PasswordCard mustChange={mustChange} />
    </section>
  );
}
