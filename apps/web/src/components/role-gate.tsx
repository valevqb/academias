import type { UserRole } from "@gym-platform/types";
import type { ReactNode } from "react";

import { useAuth } from "@/hooks/use-auth";

export interface IRoleGateProps {
  roles: readonly UserRole[];
  children: ReactNode;
  fallback?: ReactNode;
}

/** Renderiza hijos solo si el rol del usuario está permitido. */
export function RoleGate({ roles, children, fallback = null }: IRoleGateProps) {
  const { user } = useAuth();
  if (user == null || !roles.includes(user.role)) {
    return <>{fallback}</>;
  }
  return <>{children}</>;
}
