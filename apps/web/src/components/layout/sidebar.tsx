import { NavLink } from "react-router-dom";

import { useAuth } from "@/hooks/use-auth";
import { NAV_ITEMS_BY_ROLE } from "@/lib/roles";

export function Sidebar() {
  const { user } = useAuth();
  if (user == null) {
    return null;
  }
  const items = NAV_ITEMS_BY_ROLE[user.role];

  return (
    <aside className="flex w-56 shrink-0 flex-col border-r border-slate-800 bg-slate-950">
      <div className="border-b border-slate-800 px-4 py-4">
        <span className="text-lg font-semibold tracking-tight text-slate-100">
          Plataforma Gym
        </span>
      </div>
      <nav className="flex flex-col gap-0.5 p-2" aria-label="Principal">
        <NavLink
          to="/"
          end
          className={({ isActive }) =>
            [
              "rounded-md px-3 py-2 text-sm font-medium transition-colors",
              isActive
                ? "bg-indigo-600/20 text-indigo-300"
                : "text-slate-400 hover:bg-slate-900 hover:text-slate-200",
            ].join(" ")
          }
        >
          Inicio
        </NavLink>
        {items.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) =>
              [
                "rounded-md px-3 py-2 text-sm font-medium transition-colors",
                isActive
                  ? "bg-indigo-600/20 text-indigo-300"
                  : "text-slate-400 hover:bg-slate-900 hover:text-slate-200",
              ].join(" ")
            }
          >
            {item.label}
          </NavLink>
        ))}
      </nav>
    </aside>
  );
}
