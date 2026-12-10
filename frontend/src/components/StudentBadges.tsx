import { beltLabel, STATUS_LABEL, type Belt, type StudentStatus, type Stripe } from "../api/types";

export const BELT_STYLE: Record<Belt, { bg: string; fg: string; border: string }> = {
  BRANCA: { bg: "#FFFFFF", fg: "#171717", border: "#A3A3A3" },
  CINZA: { bg: "#9CA3AF", fg: "#111827", border: "#6B7280" },
  AMARELA: { bg: "#FACC15", fg: "#422006", border: "#CA8A04" },
  LARANJA: { bg: "#FB923C", fg: "#431407", border: "#EA580C" },
  VERDE: { bg: "#16A34A", fg: "#FFFFFF", border: "#15803D" },
  AZUL: { bg: "#1D4ED8", fg: "#FFFFFF", border: "#1E3A8A" },
  ROXA: { bg: "#7E22CE", fg: "#FFFFFF", border: "#581C87" },
  MARROM: { bg: "#78350F", fg: "#FFFFFF", border: "#451A03" },
  PRETA: { bg: "#0B0B0C", fg: "#FFFFFF", border: "#0B0B0C" },
};

export function BeltBadge({ belt, degrees, stripe }: { belt: Belt; degrees?: number; stripe?: Stripe }) {
  const s = BELT_STYLE[belt];
  return (
    <span className="badge" style={{ backgroundColor: s.bg, color: s.fg, border: `1px solid ${s.border}` }}>
      {beltLabel(belt, stripe)}
      {degrees !== undefined && degrees > 0 ? ` · ${degrees} ${degrees === 1 ? "grau" : "graus"}` : ""}
    </span>
  );
}

const STATUS_CLASS: Record<StudentStatus, string> = {
  ATIVO: "bg-green-100 text-green-800",
  INATIVO: "bg-neutral-200 text-neutral-700",
  AFASTADO: "bg-amber-100 text-amber-800",
};

export function StatusBadge({ status }: { status: StudentStatus }) {
  return <span className={`badge ${STATUS_CLASS[status]}`}>{STATUS_LABEL[status]}</span>;
}
