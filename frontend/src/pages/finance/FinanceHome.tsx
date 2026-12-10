import { useAuth } from "../../contexts/AuthContext";
import MonthChecklist from "./MonthChecklist";
import { StudentPayments } from "./StudentPayments";

// Aluno vê as próprias mensalidades; a equipe vê o checklist do mês.
export default function FinanceHome() {
  const { user } = useAuth();
  if (!user) return null;
  if (user.role !== "ALUNO") return <MonthChecklist />;
  if (!user.studentId) {
    return <p className="text-sm text-neutral-600">Seu cadastro de aluno ainda não foi vinculado ao seu acesso. Fale com o professor.</p>;
  }
  return <StudentPayments studentId={user.studentId} showBack={false} />;
}
