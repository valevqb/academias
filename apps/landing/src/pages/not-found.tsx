import { Link } from "react-router-dom";

export function NotFoundPage(): JSX.Element {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-slate-950 px-4 text-center">
      <p className="text-sm font-medium text-[color:var(--primary)]">404</p>
      <h1 className="mt-2 text-2xl font-semibold text-white sm:text-3xl">Página no encontrada</h1>
      <p className="mt-3 max-w-md text-slate-400">
        No existe una tienda en esta dirección, o el enlace es incorrecto.
      </p>
      <p className="mt-8 text-sm text-slate-500">
        La URL debe tener la forma{" "}
        <code className="rounded bg-slate-900 px-2 py-1 text-slate-300">
          /tu-marca/tu-sede
        </code>
      </p>
      <Link
        to="/"
        className="mt-6 text-sm font-medium text-[color:var(--primary)] hover:underline"
      >
        Volver al inicio
      </Link>
    </div>
  );
}
