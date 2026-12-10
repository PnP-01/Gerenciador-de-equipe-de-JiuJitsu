import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api, errorText } from "../../api/client";
import type { StudentPaymentsData } from "../../api/types";
import { PaymentBadge } from "../../components/PaymentBadge";
import { formatDate, formatMoney, monthLabel } from "../../utils/format";

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded-lg border border-neutral-200 bg-white p-4">
      <p className="text-xs font-medium uppercase tracking-wide text-neutral-500">{label}</p>
      <p className="mt-1 text-2xl font-extrabold">{value}</p>
    </div>
  );
}

export function StudentPayments({ studentId, showBack }: { studentId: string; showBack: boolean }) {
  const [data, setData] = useState<StudentPaymentsData | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api<StudentPaymentsData>(`/payments/students/${studentId}`)
      .then(setData)
      .catch((err) => setError(errorText(err)));
  }, [studentId]);

  return (
    <section>
      {showBack && <Link to={`/alunos/${studentId}`} className="text-sm text-neutral-600 hover:underline">← Perfil do aluno</Link>}
      <h1 className="mt-2 text-2xl font-extrabold tracking-tight">
        {data ? `Mensalidades de ${data.student.fullName}` : "Mensalidades"}
      </h1>
      {error && <p role="alert" className="mt-4 text-sm font-medium text-brand-red">{error}</p>}

      {data && (
        <>
          <div className="mt-6 grid gap-3 sm:grid-cols-4">
            <Stat label="Meses pagos" value={data.totals.paid} />
            <Stat label="Pendentes" value={data.totals.pending} />
            <Stat label="Atrasados" value={data.totals.overdue} />
            <Stat label="Em aberto" value={formatMoney(data.totals.openAmount)} />
          </div>

          <div className="mt-6 overflow-x-auto rounded-lg border border-neutral-200 bg-white">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-neutral-200 bg-neutral-50 text-neutral-600">
                <tr>
                  <th className="px-4 py-3 font-semibold">Mês</th>
                  <th className="px-4 py-3 font-semibold">Valor</th>
                  <th className="px-4 py-3 font-semibold">Vencimento</th>
                  <th className="px-4 py-3 font-semibold">Pago em</th>
                  <th className="px-4 py-3 font-semibold">Situação</th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((i) => (
                  <tr key={i.month} className="border-b border-neutral-100 last:border-0">
                    <td className="px-4 py-3 font-medium first-letter:uppercase">{monthLabel(i.month)}</td>
                    <td className="px-4 py-3">{formatMoney(i.amount)}</td>
                    <td className="px-4 py-3">{formatDate(i.dueDate)}</td>
                    <td className="px-4 py-3">{formatDate(i.paidAt)}</td>
                    <td className="px-4 py-3"><PaymentBadge status={i.status} /></td>
                  </tr>
                ))}
                {data.items.length === 0 && (
                  <tr><td colSpan={5} className="px-4 py-8 text-center text-neutral-500">Nenhuma mensalidade no período.</td></tr>
                )}
              </tbody>
            </table>
          </div>
          <p className="mt-2 text-xs text-neutral-500">Mostrando os últimos 12 meses, a partir da entrada na equipe.</p>
        </>
      )}
    </section>
  );
}

// Rota /financeiro/aluno/:studentId (equipe).
export default function StudentPaymentsPage() {
  const { studentId } = useParams();
  return <StudentPayments studentId={studentId!} showBack />;
}
