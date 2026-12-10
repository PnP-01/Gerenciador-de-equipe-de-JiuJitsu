import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import type { Role } from "../api/types";

// Sem login → /login. Com login mas sem o perfil exigido → volta ao início.
// A proteção real está no backend; isto só evita mostrar telas que o perfil não pode usar.
export function ProtectedRoute({ roles }: { roles?: Role[] }) {
  const { user, loading } = useAuth();
  const { pathname } = useLocation();
  if (loading) return <p className="p-8 text-sm text-neutral-500">Carregando…</p>;
  if (!user) return <Navigate to="/login" replace />;
  if (user.mustChangePassword && pathname !== "/conta") return <Navigate to="/conta" replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to="/" replace />;
  return <Outlet />;
}
