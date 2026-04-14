import type { UserRole } from "@gym-platform/types";

/** Etiquetas en español para mostrar roles en la interfaz. */
export const ROLE_LABELS: Record<UserRole, string> = {
  SUPER_ADMIN: "Superadministrador",
  MERCHANT_ADMIN: "Administrador de organización",
  CO_ADMIN: "Co-administrador",
  INSTRUCTOR: "Instructor/a",
  CLIENT: "Cliente",
};
