import { useEffect, useState } from "react";
import { NavLink, Outlet } from "react-router-dom";
import { api } from "../api/client";
import { beltLabel, ROLE_LABEL, type Belt, type Role, type Stripe, type Student } from "../api/types";
import { TEAM_AFFILIATION, TEAM_NAME } from "../config/team";
import { useAuth } from "../contexts/AuthContext";
import { Avatar } from "./Avatar";
import { BeltBar } from "./BeltBar";
import { Logo } from "./Logo";

const ALL: Role[] = ["ADMIN", "PROFESSOR", "ALUNO"];
const STAFF: Role[] = ["ADMIN", "PROFESSOR"];

const NAV: { to: string; label: string; roles: Role[] }[] = [
  { to: "/", label: "Dashboard", roles: ALL },
  { to: "/alunos", label: "Alunos", roles: STAFF },
  { to: "/meu-perfil", label: "Meu perfil", roles: ["ALUNO"] },
  { to: "/graduacoes", label: "Graduações", roles: ALL },
  { to: "/frequencia", label: "Frequência", roles: ALL },
  { to: "/financeiro", label: "Financeiro", roles: ALL },
  { to: "/planilhas", label: "Importar e exportar", roles: STAFF },
  { to: "/aprovacoes", label: "Aprovações", roles: STAFF },
  { to: "/usuarios", label: "Usuários", roles: ["ADMIN"] },
  { to: "/configuracoes", label: "Configurações", roles: ["ADMIN"] },
  { to: "/conta", label: "Minha conta", roles: ALL },
];

export function Layout() {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const [belt, setBelt] = useState<{ belt: Belt; degrees: number; stripe: Stripe } | null>(null);

  // Aluno: mostra a própria faixa e graus no topo.
  useEffect(() => {
    if (user?.role !== "ALUNO" || !user.studentId || user.mustChangePassword) return;
    api<Student>("/students/me")
      .then((s) => setBelt({ belt: s.belt, degrees: s.degrees, stripe: s.beltStripe }))
      .catch(() => setBelt(null));
  }, [user?.role, user?.studentId, user?.mustChangePassword]);

  if (!user) return null;

  return (
    <div className="min-h-screen">
      {open && <div className="fixed inset-0 z-30 bg-black/50 md:hidden" onClick={() => setOpen(false)} />}

      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col bg-brand-black text-white transition-transform md:translate-x-0 ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex items-center gap-3 px-4 py-5">
          <Logo size={44} />
          <div className="leading-tight">
            <p className="text-sm font-bold">{TEAM_NAME}</p>
            <p className="text-xs text-neutral-400">{TEAM_AFFILIATION}</p>
          </div>
        </div>
        <nav className="flex-1 overflow-y-auto py-2">
          {NAV.filter((i) => i.roles.includes(user.role)).map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === "/"}
              onClick={() => setOpen(false)}
              className={({ isActive }) =>
                `block border-l-4 px-5 py-2.5 text-sm ${
                  isActive
                    ? "border-brand-red bg-white/10 font-semibold text-white"
                    : "border-transparent text-neutral-300 hover:bg-white/5"
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>
      </aside>

      <div className="md:pl-64">
        <header className="sticky top-0 z-20 flex items-center justify-between border-b border-neutral-200 bg-white px-4 py-3">
          <button
            className="btn-secondary md:hidden"
            onClick={() => setOpen(true)}
            aria-label="Abrir menu"
          >
            Menu
          </button>
          <div className="ml-auto flex items-center gap-4">
            {belt && (
              <div className="flex items-center gap-2">
                <BeltBar belt={belt.belt} degrees={belt.degrees} stripe={belt.stripe} width={84} />
                <span className="hidden text-sm font-semibold sm:inline">
                  {beltLabel(belt.belt, belt.stripe)}
                  {belt.degrees > 0 ? ` · ${belt.degrees} ${belt.degrees === 1 ? "grau" : "graus"}` : ""}
                </span>
              </div>
            )}
            <Avatar url={user.photoUrl} name={user.name} size={36} />
            <div className="text-right leading-tight">
              <p className="text-sm font-semibold">{user.name}</p>
              <p className="text-xs text-neutral-500">{ROLE_LABEL[user.role]}</p>
            </div>
            <button className="btn-secondary" onClick={logout}>
              Sair
            </button>
          </div>
        </header>
        <main className="mx-auto max-w-6xl p-4 md:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
