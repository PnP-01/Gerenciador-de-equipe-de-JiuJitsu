import type { AttendanceStatus } from "../api/types";

export function AttendanceBadge({ status }: { status: AttendanceStatus }) {
  return status === "PRESENTE" ? (
    <span className="badge bg-green-100 text-green-800">Presente</span>
  ) : (
    <span className="badge bg-red-100 text-brand-red-dark">Falta</span>
  );
}

export function RateBar({ rate }: { rate: number | null }) {
  if (rate === null) return <span className="text-xs text-neutral-500">Sem registros</span>;
  return (
    <div className="flex items-center gap-2">
      <div className="h-2 w-24 overflow-hidden rounded-full bg-neutral-200">
        <div className="h-full bg-brand-red" style={{ width: `${rate}%` }} />
      </div>
      <span className="font-semibold">{rate}%</span>
    </div>
  );
}
