import { Button } from "@gym-platform/ui";
import { Link } from "react-router-dom";

export function UnauthorizedPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-slate-950 px-4 text-center">
      <p className="text-6xl font-bold text-amber-900/50">403</p>
      <h1 className="mt-2 text-xl font-semibold text-slate-100">
        No autorizado
      </h1>
      <p className="mt-2 max-w-md text-slate-400">
        No tienes permisos para acceder a esa sección.
      </p>
      <Link to="/" className="mt-8">
        <Button className="rounded-md bg-indigo-600 px-4 py-2 text-white hover:bg-indigo-500">
          Ir al inicio
        </Button>
      </Link>
    </div>
  );
}
