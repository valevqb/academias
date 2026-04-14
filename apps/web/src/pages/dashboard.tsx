import { useAuth } from "@/hooks/use-auth";

export function DashboardPage() {
  const { user } = useAuth();

  return (
    <div className="p-6">
      <h1 className="text-2xl font-semibold text-slate-100">Resumen</h1>
      <p className="mt-2 text-slate-400">
        Bienvenido{user?.name != null ? `, ${user.name}` : ""}. Usa el menú para
        gestionar tu gimnasio.
      </p>
      <dl className="mt-6 grid gap-4 sm:grid-cols-2">
        <div className="rounded-lg border border-slate-800 bg-slate-900/40 p-4">
          <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">
            Rol
          </dt>
          <dd className="mt-1 font-mono text-sm text-indigo-300">
            {user?.role ?? "—"}
          </dd>
        </div>
        <div className="rounded-lg border border-slate-800 bg-slate-900/40 p-4">
          <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">
            Correo electrónico
          </dt>
          <dd className="mt-1 text-sm text-slate-200">{user?.email ?? "—"}</dd>
        </div>
      </dl>
    </div>
  );
}
