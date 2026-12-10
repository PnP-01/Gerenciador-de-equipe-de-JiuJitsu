import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { api, errorText, fieldErrors } from "../../api/client";
import {
  CATEGORY_LABEL,
  type AgeCategory,
  type AttendanceStatus,
  type Belt,
  type Stripe,
  type RosterStudent,
  type SessionDetail,
} from "../../api/types";
import { Field } from "../../components/Field";
import { BeltBadge } from "../../components/StudentBadges";
import { nowTime, todayIso } from "../../utils/format";

interface Row {
  id: string;
  fullName: string;
  belt: Belt;
  degrees: number;
  beltStripe: Stripe;
}

export default function SessionForm() {
  const { sessionId } = useParams();
  const editing = Boolean(sessionId);
  const navigate = useNavigate();

  const [date, setDate] = useState(todayIso());
  const [startTime, setStartTime] = useState(nowTime());
  const [className, setClassName] = useState("");
  const [category, setCategory] = useState<AgeCategory | "">("");
  const [classNames, setClassNames] = useState<string[]>([]);
  const [active, setActive] = useState<RosterStudent[]>([]);
  const [editRows, setEditRows] = useState<Row[]>([]);
  const [marks, setMarks] = useState<Record<string, AttendanceStatus>>({});
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    const requests: Promise<unknown>[] = [
      api<string[]>("/attendance/class-names").then(setClassNames),
      api<RosterStudent[]>("/attendance/roster").then(setActive),
    ];
    if (sessionId) {
      requests.push(
        api<SessionDetail>(`/attendance/sessions/${sessionId}`).then((s) => {
          setDate(s.date);
          setStartTime(s.startTime);
          setClassName(s.className ?? "");
          setCategory(s.category ?? "");
          setEditRows(s.records.map((r) => ({ id: r.studentId, fullName: r.fullName, belt: r.belt, degrees: r.degrees, beltStripe: r.beltStripe })));
          setMarks(Object.fromEntries(s.records.map((r) => [r.studentId, r.status])));
        }),
      );
    }
    Promise.all(requests)
      .catch((err) => setError(errorText(err)))
      .finally(() => setLoading(false));
  }, [sessionId]);

  // Nova chamada: a lista é a dos alunos ativos (filtrada por categoria). Edição: só quem já está na chamada.
  const rows: Row[] = useMemo(
    () => (editing ? editRows : active.filter((s) => !category || s.category === category)),
    [editing, editRows, active, category],
  );
  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return q ? rows.filter((r) => r.fullName.toLowerCase().includes(q)) : rows;
  }, [rows, search]);

  const statusOf = (id: string): AttendanceStatus => marks[id] ?? "FALTA";
  const present = rows.filter((r) => statusOf(r.id) === "PRESENTE").length;
  const addable = editing ? active.filter((s) => !editRows.some((r) => r.id === s.id)) : [];

  const toggle = (id: string) => setMarks((m) => ({ ...m, [id]: statusOf(id) === "PRESENTE" ? "FALTA" : "PRESENTE" }));
  const markVisible = (status: AttendanceStatus) =>
    setMarks((m) => ({ ...m, ...Object.fromEntries(visible.map((r) => [r.id, status])) }));

  function addStudent(id: string) {
    const s = active.find((a) => a.id === id);
    if (!s) return;
    setEditRows((rs) => [...rs, { id: s.id, fullName: s.fullName, belt: s.belt, degrees: s.degrees, beltStripe: s.beltStripe }]);
    setMarks((m) => ({ ...m, [id]: "PRESENTE" }));
  }

  async function save() {
    setError("");
    setErrors({});
    setSaving(true);
    const body = {
      date,
      startTime,
      className: className.trim() || null,
      category: category || null,
      records: rows.map((r) => ({ studentId: r.id, status: statusOf(r.id) })),
    };
    try {
      if (editing) await api(`/attendance/sessions/${sessionId}`, { method: "PATCH", body });
      else await api("/attendance/sessions", { method: "POST", body });
      navigate("/frequencia");
    } catch (err) {
      setErrors(fieldErrors(err));
      setError(errorText(err));
    } finally {
      setSaving(false);
    }
  }

  async function remove() {
    if (!confirm("Excluir esta chamada? Todos os registros de presença dela serão apagados.")) return;
    try {
      await api(`/attendance/sessions/${sessionId}`, { method: "DELETE" });
      navigate("/frequencia");
    } catch (err) {
      setError(errorText(err));
    }
  }

  if (loading) return <p className="text-sm text-neutral-500">Carregando…</p>;

  return (
    <section className="max-w-3xl">
      <Link to="/frequencia" className="text-sm text-neutral-600 hover:underline">← Frequência</Link>
      <div className="mt-2 flex items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold tracking-tight">{editing ? "Editar chamada" : "Nova chamada"}</h1>
        {editing && <button className="btn-danger" onClick={remove}>Excluir chamada</button>}
      </div>

      <div className="mt-6 grid gap-4 rounded-lg border border-neutral-200 bg-white p-6 sm:grid-cols-2">
        <Field label="Data do treino" htmlFor="date" error={errors.date}>
          <input id="date" type="date" className="input" value={date} max={todayIso()} onChange={(e) => setDate(e.target.value)} />
        </Field>
        <Field label="Horário" htmlFor="time" error={errors.startTime}>
          <input id="time" type="time" className="input" value={startTime} onChange={(e) => setStartTime(e.target.value)} />
        </Field>
        <Field label="Turma (opcional)" htmlFor="turma" error={errors.className} hint="Ex.: Adulto 19h, Kids. Escolha uma já usada ou digite uma nova.">
          <input id="turma" list="turmas" className="input" value={className} onChange={(e) => setClassName(e.target.value)} />
          <datalist id="turmas">
            {classNames.map((c) => (
              <option key={c} value={c} />
            ))}
          </datalist>
        </Field>
        <Field label="Quem participa" htmlFor="category" error={errors.category}>
          <select id="category" className="input" value={category} disabled={editing} onChange={(e) => setCategory(e.target.value as AgeCategory | "")}>
            <option value="">Todos os alunos ativos</option>
            {(Object.keys(CATEGORY_LABEL) as AgeCategory[]).map((c) => (
              <option key={c} value={c}>{CATEGORY_LABEL[c]} ({c === "INFANTIL" ? "menos de 16 anos" : "16 anos ou mais"})</option>
            ))}
          </select>
        </Field>
      </div>

      <div className="mt-6 rounded-lg border border-neutral-200 bg-white">
        <div className="flex flex-wrap items-center gap-3 border-b border-neutral-200 p-4">
          <input className="input sm:max-w-xs" type="search" placeholder="Buscar aluno na lista" aria-label="Buscar aluno na lista" value={search} onChange={(e) => setSearch(e.target.value)} />
          <button type="button" className="btn-secondary" onClick={() => markVisible("PRESENTE")}>Marcar todos presentes</button>
          <button type="button" className="btn-secondary" onClick={() => markVisible("FALTA")}>Limpar marcações</button>
          <p className="ml-auto text-sm text-neutral-600" role="status">
            <strong>{present}</strong> presentes · <strong>{rows.length - present}</strong> faltas
          </p>
        </div>

        <ul>
          {visible.map((r) => {
            const isPresent = statusOf(r.id) === "PRESENTE";
            return (
              <li key={r.id} className="border-b border-neutral-100 last:border-0">
                <label className={`flex cursor-pointer items-center gap-3 px-4 py-3 ${isPresent ? "bg-green-50" : "hover:bg-neutral-50"}`}>
                  <input type="checkbox" className="h-5 w-5 accent-[#C8102E]" checked={isPresent} onChange={() => toggle(r.id)} />
                  <span className="flex-1 text-sm font-medium">{r.fullName}</span>
                  <BeltBadge belt={r.belt} degrees={r.degrees} stripe={r.beltStripe} />
                  <span className={`w-14 text-right text-xs font-semibold ${isPresent ? "text-green-800" : "text-neutral-500"}`}>
                    {isPresent ? "Presente" : "Falta"}
                  </span>
                </label>
              </li>
            );
          })}
          {visible.length === 0 && (
            <li className="px-4 py-8 text-center text-sm text-neutral-500">
              {rows.length === 0 ? "Nenhum aluno ativo para esta chamada." : "Nenhum aluno encontrado na busca."}
            </li>
          )}
        </ul>

        {addable.length > 0 && (
          <div className="border-t border-neutral-200 p-4">
            <label htmlFor="add" className="label">Adicionar aluno que não está nesta chamada</label>
            <select id="add" className="input sm:max-w-xs" value="" onChange={(e) => e.target.value && addStudent(e.target.value)}>
              <option value="">Selecione…</option>
              {addable.map((s) => (
                <option key={s.id} value={s.id}>{s.fullName}</option>
              ))}
            </select>
          </div>
        )}
      </div>

      {error && <p role="alert" className="mt-4 text-sm font-medium text-brand-red">{error}</p>}
      <div className="mt-6 flex gap-2">
        <button className="btn-primary" disabled={saving || rows.length === 0} onClick={save}>
          {saving ? "Salvando…" : editing ? "Salvar alterações" : "Salvar chamada"}
        </button>
        <Link to="/frequencia" className="btn-secondary">Cancelar</Link>
      </div>
    </section>
  );
}
