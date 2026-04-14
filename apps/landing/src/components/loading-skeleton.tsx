export function LoadingSkeleton(): JSX.Element {
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100" aria-busy="true" aria-label="Cargando">
      <div className="h-[min(52vh,420px)] animate-pulse bg-slate-800" />
      <div className="mx-auto max-w-4xl space-y-8 px-4 py-12">
        <div className="h-8 w-2/3 max-w-md animate-pulse rounded bg-slate-800" />
        <div className="space-y-2">
          <div className="h-4 animate-pulse rounded bg-slate-800" />
          <div className="h-4 w-5/6 animate-pulse rounded bg-slate-800" />
          <div className="h-4 w-4/6 animate-pulse rounded bg-slate-800" />
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="h-28 animate-pulse rounded-xl bg-slate-800" />
          ))}
        </div>
      </div>
    </div>
  );
}
