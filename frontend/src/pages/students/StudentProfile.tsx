import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { api, errorText, fieldErrors } from "../../api/client";
import type { Student } from "../../api/types";
import { Field } from "../../components/Field";
import { StudentDetails } from "../../components/StudentDetails";
import { useAuth } from "../../contexts/AuthContext";

export default function StudentProfile() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [student, setStudent] = useState<Student | null>(null);
  const [error, setError] = useState("");
  const [accessEmail, setAccessEmail] = useState("");
  const [accessPassword, setAccessPassword] = useState("");
  const [accessErrors, setAccessErrors] = useState<Record<string, string>>({});
  const [accessError, setAccessError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api<Student>(`/students/${id}`)
      .then((s) => {
        setStudent(s);
        setAccessEmail(s.email ?? "");
      })
      .catch((err) => setError(errorText(err)));
  }, [id]);

  async function remove() {
    if (!student) return;
    if (!confirm(`Excluir ${student.fullName}? Presenças, mensalidades e histórico dele também serão apagados. Essa ação não pode ser desfeita.`)) return;
    try {
      await api(`/students/${student.id}`, { method: "DELETE" });
      navigate("/alunos");
    } catch (err) {
      setError(errorText(err));
    }
  }

  async function createAccess(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setAccessError("");
    setAccessErrors({});
    try {
      setStudent(await api<Student>(`/students/${id}/access`, { method: "POST", body: { email: accessEmail, password: accessPassword } }));
      setAccessPassword("");
    } catch (err) {
      setAccessErrors(fieldErrors(err));
      setAccessError(errorText(err));
    } finally {
      setSaving(false);
    }
  }

  if (error && !student) {
    return (
      <section>
        <p role="alert" className="text-sm font-medium text-brand-red">{error}</p>
        <Link to="/alunos" className="mt-4 inline-block text-sm hover:underline">← Voltar para alunos</Link>
      </section>
    );
  }
  if (!student) return <p className="text-sm text-neutral-500">Carregando…</p>;

  return (
    <section>
      <Link to="/alunos" className="text-sm text-neutral-600 hover:underline">← Alunos</Link>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold tracking-tight">{student.fullName}</h1>
        <div className="flex gap-2">
          <Link to={`/alunos/${student.id}/editar`} className="btn-secondary">Editar</Link>
          {user?.role === "ADMIN" && <button className="btn-danger" onClick={remove}>Excluir</button>}
        </div>
      </div>

      {error && <p role="alert" className="mt-4 text-sm font-medium text-brand-red">{error}</p>}

      <div className="mt-6 space-y-6">
        <StudentDetails student={student} />

        <div className="rounded-lg border border-neutral-200 bg-white p-6">
          <h2 className="font-bold">Acesso ao sistema</h2>
          {student.hasAccess ? (
            <p className="mt-2 text-sm text-neutral-700">Este aluno entra com o e-mail <strong>{student.accessEmail}</strong>.</p>
          ) : (
            <form onSubmit={createAccess} noValidate className="mt-3 grid gap-4 sm:grid-cols-2">
              <p className="text-sm text-neutral-600 sm:col-span-2">Este aluno ainda não tem login. Crie um acesso para ele consultar o próprio perfil.</p>
              <Field label="E-mail de acesso" htmlFor="acc-email" error={accessErrors.email}>
                <input id="acc-email" type="email" className="input" value={accessEmail} onChange={(e) => setAccessEmail(e.target.value)} />
              </Field>
              <Field label="Senha inicial" htmlFor="acc-pass" error={accessErrors.password} hint="Mínimo de 8 caracteres.">
                <input id="acc-pass" type="password" autoComplete="new-password" className="input" value={accessPassword} onChange={(e) => setAccessPassword(e.target.value)} />
              </Field>
              {accessError && Object.keys(accessErrors).length === 0 && (
                <p role="alert" className="text-sm font-medium text-brand-red sm:col-span-2">{accessError}</p>
              )}
              <div className="sm:col-span-2">
                <button className="btn-primary" disabled={saving}>{saving ? "Criando…" : "Criar acesso"}</button>
              </div>
            </form>
          )}
        </div>

        <div className="rounded-lg border border-dashed border-neutral-300 bg-white p-6 text-sm text-neutral-600">
          Histórico de graduações (Etapa 3), presenças (Etapa 4) e mensalidades (Etapa 5) deste aluno aparecem aqui.
        </div>
      </div>
    </section>
  );
}
