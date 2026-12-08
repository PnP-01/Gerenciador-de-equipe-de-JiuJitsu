import { Navigate, Route, Routes } from "react-router-dom";
import { ComingSoon } from "./components/ComingSoon";
import { Layout } from "./components/Layout";
import { ProtectedRoute } from "./routes/ProtectedRoute";
import Account from "./pages/Account";
import Dashboard from "./pages/Dashboard";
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
          <Route
            path="graduacoes"
            element={<ComingSoon title="Graduações" stage={3} what="Faixas, graus, critérios e progresso até a próxima graduação." />}
          />
          <Route
            path="frequencia"
            element={<ComingSoon title="Frequência" stage={4} what="Registro coletivo de presenças e histórico de treinos." />}
          />
          <Route
            path="financeiro"
            element={<ComingSoon title="Financeiro" stage={5} what="Mensalidades, pagamentos e situação financeira." />}
          />

          <Route element={<ProtectedRoute roles={["ALUNO"]} />}>
            <Route path="meu-perfil" element={<MyProfile />} />
          </Route>

          <Route element={<ProtectedRoute roles={["ADMIN", "PROFESSOR"]} />}>
            <Route path="alunos" element={<StudentList />} />
            <Route path="alunos/novo" element={<StudentForm />} />
            <Route path="alunos/:id" element={<StudentProfile />} />
            <Route path="alunos/:id/editar" element={<StudentForm />} />
            <Route
              path="planilhas"
              element={<ComingSoon title="Importar e exportar" stage={6} what="Importação com prévia e exportação em Excel e CSV." />}
            />
            <Route
              path="aprovacoes"
              element={<ComingSoon title="Aprovações" stage={7} what="Solicitações de alteração feitas pelos alunos." />}
            />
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
