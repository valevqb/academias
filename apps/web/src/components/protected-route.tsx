import { Navigate, Outlet, useLocation } from "react-router-dom";

import { useAuth } from "@/hooks/use-auth";
import { roleCanAccessPath } from "@/lib/roles";

export interface IProtectedRouteProps {
  children?: React.ReactNode;
}

/** Exige sesión válida y permiso según la ruta (`lib/roles`). */
export function ProtectedRoute({ children }: IProtectedRouteProps) {
  const location = useLocation();
  const { isAuthenticated, user } = useAuth();

  if (!isAuthenticated || user == null) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  if (!roleCanAccessPath(user.role, location.pathname)) {
    return <Navigate to="/unauthorized" replace />;
  }

  if (children != null) {
    return <>{children}</>;
  }

  return <Outlet />;
}
