import type { ReactNode } from "react";
import type { Student } from "../api/types";
import { formatCpf, formatDate } from "../utils/format";
import { BeltBadge, StatusBadge } from "./StudentBadges";

function Item({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <dt className="text-xs font-medium uppercase tracking-wide text-neutral-500">{label}</dt>
      <dd className="mt-0.5 text-sm">{children || "—"}</dd>
    </div>
  );
}

// Exibição somente leitura. Usada no perfil da equipe e no "Meu perfil" do aluno.
export function StudentDetails({ student: s }: { student: Student }) {
  return (
    <div className="rounded-lg border border-neutral-200 bg-white p-6">
      <dl className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        <Item label="Idade">{`${s.age} anos (${formatDate(s.birthDate)})`}</Item>
        <Item label="CPF">{formatCpf(s.cpf)}</Item>
        <Item label="Situação">
          <StatusBadge status={s.status} />
        </Item>
        <Item label="Telefone">{s.phone}</Item>
        <Item label="WhatsApp">{s.whatsapp}</Item>
        <Item label="E-mail">{s.email}</Item>
        <Item label="Entrada na equipe">{formatDate(s.joinedAt)}</Item>
        <Item label="Graduação atual">
          <BeltBadge belt={s.belt} degrees={s.degrees} stripe={s.beltStripe} />
        </Item>
        <Item label="Última graduação">{formatDate(s.lastGraduationAt)}</Item>
        {s.notes !== undefined && (
          <div className="sm:col-span-2 lg:col-span-3">
            <Item label="Observações">{s.notes}</Item>
          </div>
        )}
      </dl>
    </div>
  );
}
