import type { UserRole } from "@gym-platform/types";

export interface INavItem {
  label: string;
  to: string;
}

/** Rutas exactas y qué roles pueden acceder. */
export const ROUTE_ROLES: Record<string, readonly UserRole[]> = {
  "/": ["SUPER_ADMIN", "MERCHANT_ADMIN", "CO_ADMIN", "INSTRUCTOR", "CLIENT"],
  "/merchants": ["SUPER_ADMIN", "MERCHANT_ADMIN"],
  "/stores": ["SUPER_ADMIN", "MERCHANT_ADMIN", "CO_ADMIN"],
  "/users": ["SUPER_ADMIN", "MERCHANT_ADMIN", "CO_ADMIN"],
  "/classes": ["SUPER_ADMIN", "MERCHANT_ADMIN", "CO_ADMIN", "INSTRUCTOR"],
  "/bookings": [
    "SUPER_ADMIN",
    "MERCHANT_ADMIN",
    "CO_ADMIN",
    "INSTRUCTOR",
    "CLIENT",
  ],
  "/settings": ["SUPER_ADMIN"],
  "/my-classes": ["INSTRUCTOR"],
  "/schedule": ["INSTRUCTOR"],
  "/my-bookings": ["CLIENT"],
  "/profile": ["CLIENT"],
};

/** Rutas con segmentos dinámicos (`/merchants/:id`, `/stores/:id`). */
const ROUTE_PREFIX_RULES: { prefix: string; roles: readonly UserRole[] }[] = [
  { prefix: "/merchants", roles: ["SUPER_ADMIN", "MERCHANT_ADMIN"] },
  { prefix: "/stores", roles: ["SUPER_ADMIN", "MERCHANT_ADMIN", "CO_ADMIN"] },
  {
    prefix: "/users",
    roles: ["SUPER_ADMIN", "MERCHANT_ADMIN", "CO_ADMIN"],
  },
  {
    prefix: "/classes",
    roles: ["SUPER_ADMIN", "MERCHANT_ADMIN", "CO_ADMIN", "INSTRUCTOR"],
  },
  {
    prefix: "/bookings",
    roles: [
      "SUPER_ADMIN",
      "MERCHANT_ADMIN",
      "CO_ADMIN",
      "INSTRUCTOR",
      "CLIENT",
    ],
  },
];

export const NAV_ITEMS_BY_ROLE: Record<UserRole, INavItem[]> = {
  SUPER_ADMIN: [
    { label: "Organizaciones", to: "/merchants" },
    { label: "Tiendas", to: "/stores" },
    { label: "Usuarios", to: "/users" },
    { label: "Clases", to: "/classes" },
    { label: "Reservas", to: "/bookings" },
    { label: "Ajustes", to: "/settings" },
  ],
  MERCHANT_ADMIN: [
    { label: "Mi organización", to: "/merchants" },
    { label: "Tiendas", to: "/stores" },
    { label: "Usuarios", to: "/users" },
    { label: "Clases", to: "/classes" },
    { label: "Reservas", to: "/bookings" },
  ],
  CO_ADMIN: [
    { label: "Tiendas (asignadas)", to: "/stores" },
    { label: "Usuarios", to: "/users" },
    { label: "Clases", to: "/classes" },
    { label: "Reservas", to: "/bookings" },
  ],
  INSTRUCTOR: [
    { label: "Mis clases", to: "/my-classes" },
    { label: "Horario", to: "/schedule" },
    { label: "Reservas", to: "/bookings" },
  ],
  CLIENT: [
    { label: "Mis Reservas", to: "/my-bookings" },
    { label: "Mi Perfil", to: "/profile" },
  ],
};

export function roleCanAccessPath(role: UserRole, path: string): boolean {
  const exact = ROUTE_ROLES[path];
  if (exact != null) {
    return (exact as readonly UserRole[]).includes(role);
  }
  for (const { prefix, roles } of ROUTE_PREFIX_RULES) {
    if (path === prefix || path.startsWith(`${prefix}/`)) {
      return (roles as readonly UserRole[]).includes(role);
    }
  }
  return true;
}
