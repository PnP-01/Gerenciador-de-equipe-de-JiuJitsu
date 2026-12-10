import { Navigate, Route, Routes } from "react-router-dom";
import { ComingSoon } from "./components/ComingSoon";
import { Layout } from "./components/Layout";
import { ProtectedRoute } from "./routes/ProtectedRoute";
import Account from "./pages/Account";
import Dashboard from "./pages/Dashboard";
import Criteria from "./pages/graduations/Criteria";
import GraduationsHome from "./pages/graduations/GraduationsHome";
import GraduationStudentPage from "./pages/graduations/GraduationDetail";
import AttendanceHome from "./pages/attendance/AttendanceHome";
import AttendanceReport from "./pages/attendance/AttendanceReport";
import SessionForm from "./pages/attendance/SessionForm";
import StudentAttendancePage from "./pages/attendance/StudentAttendance";
import FinanceHome from "./pages/finance/FinanceHome";
import StudentPaymentsPage from "./pages/finance/StudentPayments";
import Approvals from "./pages/Approvals";
import Login from "./pages/Login";
import MyProfile from "./pages/students/MyProfile";
import StudentForm from "./pages/students/StudentForm";
import StudentList from "./pages/students/StudentList";
import StudentProfile from "./pages/students/StudentProfile";
import Users from "./pages/Users";

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />

      <Route element={<ProtectedRoute />}>
        <Route element={<Layout />}>
          <Route index element={<Dashboard />} />
          <Route path="conta" element={<Account />} />
          <Route path="graduacoes" element={<GraduationsHome />} />
          <Route path="frequencia" element={<AttendanceHome />} />
          <Route path="financeiro" element={<FinanceHome />} />

          <Route element={<ProtectedRoute roles={["ALUNO"]} />}>
            <Route path="meu-perfil" element={<MyProfile />} />
          </Route>

          <Route element={<ProtectedRoute roles={["ADMIN", "PROFESSOR"]} />}>
            <Route path="financeiro/aluno/:studentId" element={<StudentPaymentsPage />} />
            <Route path="frequencia/nova" element={<SessionForm />} />
            <Route path="frequencia/relatorio" element={<AttendanceReport />} />
            <Route path="frequencia/aluno/:studentId" element={<StudentAttendancePage />} />
            <Route path="frequencia/:sessionId" element={<SessionForm />} />
            <Route path="graduacoes/criterios" element={<Criteria />} />
            <Route path="graduacoes/:studentId" element={<GraduationStudentPage />} />
            <Route path="alunos" element={<StudentList />} />
            <Route path="alunos/novo" element={<StudentForm />} />
            <Route path="alunos/:id" element={<StudentProfile />} />
            <Route path="alunos/:id/editar" element={<StudentForm />} />
            <Route
              path="planilhas"
              element={<ComingSoon title="Importar e exportar" stage={6} what="Importação com prévia e exportação em Excel e CSV." />}
            />
            <Route path="aprovacoes" element={<Approvals />} />
          </Route>

          <Route element={<ProtectedRoute roles={["ADMIN"]} />}>
            <Route path="usuarios" element={<Users />} />
            <Route
              path="configuracoes"
              element={<ComingSoon title="Configurações" stage={7} what="Nome e logo da equipe e preferências do sistema." />}
            />
          </Route>
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
