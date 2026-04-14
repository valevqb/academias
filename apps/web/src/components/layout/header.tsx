import { Button } from "@gym-platform/ui";
import { useNavigate } from "react-router-dom";

import { useAuth } from "@/hooks/use-auth";

export function Header() {
  const { user, logout, isAuthBusy } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate("/login", { replace: true });
  };

  const initial =
    user?.name?.trim()?.charAt(0)?.toUpperCase() ??
    user?.email?.charAt(0)?.toUpperCase() ??
    "?";

  return (
    <header className="flex h-14 shrink-0 items-center justify-between border-b border-slate-800 bg-slate-950/80 px-4 backdrop-blur">
      <div className="text-sm font-medium text-slate-400">Administración</div>
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-2">
          <div className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-full bg-indigo-600 text-sm font-semibold text-white">
            {user?.avatarUrl != null && user.avatarUrl !== "" ? (
              <img
                src={user.avatarUrl}
                alt=""
                className="h-9 w-9 object-cover"
              />
            ) : (
              <span aria-hidden>{initial}</span>
            )}
          </div>
          <div className="hidden text-left sm:block">
            <div className="text-sm font-medium text-slate-100">
              {user?.name ?? "Usuario"}
            </div>
            <div className="text-xs text-slate-500">{user?.email}</div>
          </div>
        </div>
        <Button
          type="button"
          className="rounded-md border border-slate-700 bg-transparent px-3 py-1.5 text-sm text-slate-200 hover:bg-slate-800"
          onClick={() => void handleLogout()}
          disabled={isAuthBusy}
        >
          Salir
        </Button>
      </div>
    </header>
  );
}
