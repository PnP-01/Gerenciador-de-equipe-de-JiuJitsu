import { useAuth } from "../../contexts/AuthContext";
import SessionList from "./SessionList";
import { StudentAttendance } from "./StudentAttendance";

// Aluno vê a própria frequência; a equipe vê a lista de chamadas.
export default function AttendanceHome() {
  const { user } = useAuth();
  if (!user) return null;
  if (user.role !== "ALUNO") return <SessionList />;
  if (!user.studentId) {
    return <p className="text-sm text-neutral-600">Seu cadastro de aluno ainda não foi vinculado ao seu acesso. Fale com o professor.</p>;
  }
  return <StudentAttendance studentId={user.studentId} showBack={false} />;
}
