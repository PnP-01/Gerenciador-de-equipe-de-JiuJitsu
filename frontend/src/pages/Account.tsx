import { useState, type FormEvent } from "react";
import { api, errorText } from "../api/client";
import { ROLE_LABEL } from "../api/types";
import { useAuth } from "../contexts/AuthContext";

export default function Account() {
  const { user } = useAuth();
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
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
    } catch (err) {
      setMsg({ ok: false, text: errorText(err) });
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="max-w-md">
      <h1 className="text-2xl font-extrabold tracking-tight">Minha conta</h1>
      <p className="mt-1 text-sm text-neutral-600">
        {user?.email} · {user && ROLE_LABEL[user.role]}
      </p>

      <form onSubmit={onSubmit} className="mt-6 space-y-4 rounded-lg border border-neutral-200 bg-white p-6">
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
        {msg && (
          <p role="alert" className={`text-sm font-medium ${msg.ok ? "text-green-700" : "text-brand-red"}`}>{msg.text}</p>
        )}
        <button className="btn-primary" disabled={saving}>{saving ? "Salvando…" : "Salvar senha"}</button>
      </form>
    </section>
  );
}
