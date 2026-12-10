import { useAuth } from "../../contexts/AuthContext";
import { GraduationDetail } from "./GraduationDetail";
import GraduationsOverview from "./GraduationsOverview";

// Aluno vê a própria graduação; a equipe vê o painel de todos os alunos.
export default function GraduationsHome() {
  const { user } = useAuth();
  if (!user) return null;
  if (user.role !== "ALUNO") return <GraduationsOverview />;
  if (!user.studentId) {
    return <p className="text-sm text-neutral-600">Seu cadastro de aluno ainda não foi vinculado ao seu acesso. Fale com o professor.</p>;
  }
  return <GraduationDetail studentId={user.studentId} canRegister={false} showBack={false} />;
}
