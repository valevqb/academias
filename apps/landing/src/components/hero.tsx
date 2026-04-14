import { Button } from "@gym-platform/ui";

interface IHeroProps {
  storeName: string;
  tagline?: string;
  heroImageUrl?: string;
  logoUrl?: string;
  showContactSection?: boolean;
  showScheduleSection?: boolean;
}

export function Hero({
  storeName,
  tagline,
  heroImageUrl,
  logoUrl,
  showContactSection = true,
  showScheduleSection = true,
}: IHeroProps): JSX.Element {
  return (
    <header className="relative isolate overflow-hidden">
      <div
        className="absolute inset-0 bg-slate-900"
        style={
          heroImageUrl != null && heroImageUrl !== ""
            ? {
                backgroundImage: `linear-gradient(to bottom, rgba(15,23,42,0.55), rgba(15,23,42,0.92)), url(${heroImageUrl})`,
                backgroundSize: "cover",
                backgroundPosition: "center",
              }
            : {
                background: `linear-gradient(135deg, var(--secondary) 0%, #0f172a 50%, var(--primary) 100%)`,
              }
        }
      />
      <div className="relative mx-auto flex min-h-[min(52vh,420px)] max-w-5xl flex-col items-center justify-center gap-4 px-4 py-16 text-center sm:py-20">
        {logoUrl != null && logoUrl !== "" ? (
          <img
            src={logoUrl}
            alt=""
            className="h-16 w-auto max-w-[200px] object-contain sm:h-20"
            width={200}
            height={80}
          />
        ) : null}
        <h1 className="text-4xl font-bold tracking-tight text-white sm:text-5xl">{storeName}</h1>
        {tagline != null && tagline !== "" ? (
          <p className="max-w-xl text-lg text-slate-200 sm:text-xl">{tagline}</p>
        ) : (
          <p className="max-w-xl text-lg text-slate-300 sm:text-xl">
            Clases, horarios e instructores en un solo lugar.
          </p>
        )}
        {showContactSection || showScheduleSection ? (
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            {showContactSection ? (
              <Button
                type="button"
                className="rounded-lg px-5 py-2.5 text-sm font-semibold text-white shadow-lg transition hover:opacity-95"
                style={{ backgroundColor: "var(--primary)" }}
                onClick={() => {
                  document.getElementById("contact")?.scrollIntoView({ behavior: "smooth" });
                }}
              >
                Contacto
              </Button>
            ) : null}
            {showScheduleSection ? (
              <Button
                type="button"
                className="rounded-lg border border-white/25 bg-white/10 px-5 py-2.5 text-sm font-semibold text-white backdrop-blur hover:bg-white/15"
                onClick={() => {
                  document.getElementById("schedule")?.scrollIntoView({ behavior: "smooth" });
                }}
              >
                Horario
              </Button>
            ) : null}
          </div>
        ) : null}
      </div>
    </header>
  );
}
