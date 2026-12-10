import type { PaymentState } from "../api/types";

const STYLE: Record<PaymentState, { cls: string; label: string }> = {
  PAGO: { cls: "bg-green-100 text-green-800", label: "Pago" },
  PENDENTE: { cls: "bg-amber-100 text-amber-800", label: "Pendente" },
  ATRASADO: { cls: "bg-red-100 text-brand-red-dark", label: "Atrasado" },
};

export function PaymentBadge({ status }: { status: PaymentState }) {
  const s = STYLE[status];
  return <span className={`badge ${s.cls}`}>{s.label}</span>;
}
