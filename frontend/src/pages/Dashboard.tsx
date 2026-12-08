import { ROLE_LABEL } from "../api/types";
import { useAuth } from "../contexts/AuthContext";

export default function Dashboard() {
  const { user } = useAuth();
  if (!user) return null;

  return (
    <section>
      <h1 className="text-2xl font-extrabold tracking-tight">Olá, {user.name.split(" ")[0]}</h1>
      <p className="mt-1 text-sm text-neutral-600">Você está logado como {ROLE_LABEL[user.role].toLowerCase()}.</p>
      <div className="mt-6 rounded-lg border border-dashed border-neutral-300 bg-white p-6">
        <p className="font-semibold">Os indicadores da equipe aparecem aqui conforme os módulos forem entregues.</p>
        <p className="mt-1 text-sm text-neutral-600">
          Alunos ativos e alunos por faixa (Etapa 2 e 3), presenças do mês (Etapa 4) e mensalidades pendentes (Etapa 5).
        </p>
      </div>
    </section>
  );
}
