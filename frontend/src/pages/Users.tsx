import { useCallback, useEffect, useState, type FormEvent } from "react";
import { api, errorText } from "../api/client";
import { ROLE_LABEL, type ManagedUser, type Role } from "../api/types";
import { useAuth } from "../contexts/AuthContext";

type FormState = { id?: string; name: string; email: string; password: string; role: Role };
const EMPTY: FormState = { name: "", email: "", password: "", role: "PROFESSOR" };

export default function Users() {
  const { user: me } = useAuth();
  const [users, setUsers] = useState<ManagedUser[]>([]);
  const [error, setError] = useState("");
  const [form, setForm] = useState<FormState | null>(null);
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    try {
      setUsers(await api<ManagedUser[]>("/users"));
    } catch (err) {
      setError(errorText(err));
    }
  }, []);
  useEffect(() => {
    load();
  }, [load]);

  async function save(e: FormEvent) {
    e.preventDefault();
    if (!form) return;
    setSaving(true);
    setFormError("");
    try {
      if (form.id) {
        const { id, password, ...rest } = form;
        await api(`/users/${id}`, { method: "PATCH", body: { ...rest, ...(password ? { password } : {}) } });
      } else {
        const { id: _id, ...body } = form;
        await api("/users", { method: "POST", body });
      }
      setForm(null);
      await load();
    } catch (err) {
      setFormError(errorText(err));
    } finally {
      setSaving(false);
    }
  }

  async function toggleActive(u: ManagedUser) {
    setError("");
    try {
      await api(`/users/${u.id}`, { method: "PATCH", body: { active: !u.active } });
      await load();
    } catch (err) {
      setError(errorText(err));
    }
  }

  async function remove(u: ManagedUser) {
    if (!confirm(`Excluir o usuário ${u.name}? Essa ação não pode ser desfeita.`)) return;
    setError("");
    try {
      await api(`/users/${u.id}`, { method: "DELETE" });
      await load();
    } catch (err) {
      setError(errorText(err));
    }
  }

  return (
    <section>
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-extrabold tracking-tight">Usuários</h1>
        <button className="btn-primary" onClick={() => { setFormError(""); setForm(EMPTY); }}>
          Novo usuário
        </button>
      </div>

      {error && <p role="alert" className="mt-4 text-sm font-medium text-brand-red">{error}</p>}

      <div className="mt-6 overflow-x-auto rounded-lg border border-neutral-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-neutral-200 bg-neutral-50 text-neutral-600">
            <tr>
              <th className="px-4 py-3 font-semibold">Nome</th>
              <th className="px-4 py-3 font-semibold">E-mail</th>
              <th className="px-4 py-3 font-semibold">Perfil</th>
              <th className="px-4 py-3 font-semibold">Situação</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id} className="border-b border-neutral-100 last:border-0">
                <td className="px-4 py-3 font-medium">{u.name}</td>
                <td className="px-4 py-3">{u.email}</td>
                <td className="px-4 py-3">{ROLE_LABEL[u.role]}</td>
                <td className="px-4 py-3">
                  <span className={`badge ${u.active ? "bg-green-100 text-green-800" : "bg-neutral-200 text-neutral-700"}`}>
                    {u.active ? "Ativo" : "Inativo"}
                  </span>
                </td>
                <td className="whitespace-nowrap px-4 py-3 text-right">
                  <button className="btn-secondary mr-2" onClick={() => { setFormError(""); setForm({ id: u.id, name: u.name, email: u.email, password: "", role: u.role }); }}>
                    Editar
                  </button>
                  {u.id !== me?.id && (
                    <>
                      <button className="btn-secondary mr-2" onClick={() => toggleActive(u)}>
                        {u.active ? "Desativar" : "Ativar"}
                      </button>
                      <button className="btn-danger" onClick={() => remove(u)}>Excluir</button>
                    </>
                  )}
                </td>
              </tr>
            ))}
            {users.length === 0 && (
              <tr><td colSpan={5} className="px-4 py-6 text-center text-neutral-500">Nenhum usuário cadastrado.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      {form && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" role="dialog" aria-modal="true">
          <form onSubmit={save} className="w-full max-w-md space-y-4 rounded-xl bg-white p-6">
            <h2 className="text-lg font-bold">{form.id ? "Editar usuário" : "Novo usuário"}</h2>
            <div>
              <label htmlFor="u-name" className="label">Nome</label>
              <input id="u-name" className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </div>
            <div>
              <label htmlFor="u-email" className="label">E-mail</label>
              <input id="u-email" type="email" className="input" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            </div>
            <div>
              <label htmlFor="u-role" className="label">Perfil</label>
              <select id="u-role" className="input" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value as Role })}>
                {(Object.keys(ROLE_LABEL) as Role[]).filter((r) => form.id || r !== "ALUNO").map((r) => (
                  <option key={r} value={r}>{ROLE_LABEL[r]}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="u-pass" className="label">{form.id ? "Nova senha (deixe em branco para manter)" : "Senha (mínimo de 8 caracteres)"}</label>
              <input id="u-pass" type="password" autoComplete="new-password" className="input" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
            </div>
            {formError && <p role="alert" className="text-sm font-medium text-brand-red">{formError}</p>}
            <div className="flex justify-end gap-2">
              <button type="button" className="btn-secondary" onClick={() => setForm(null)}>Cancelar</button>
              <button className="btn-primary" disabled={saving}>{saving ? "Salvando…" : "Salvar"}</button>
            </div>
          </form>
        </div>
      )}
    </section>
  );
}
