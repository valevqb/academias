import type { IPublicStoreClassView } from "@gym-platform/types";
import { useMemo } from "react";

interface IInstructorCardModel {
  name: string;
  classNames: string[];
}

function buildInstructorCards(classes: IPublicStoreClassView[]): IInstructorCardModel[] {
  const byName = new Map<string, Set<string>>();
  for (const c of classes) {
    if (c.instructorName == null || c.instructorName.trim() === "") {
      continue;
    }
    const name = c.instructorName.trim();
    if (!byName.has(name)) {
      byName.set(name, new Set());
    }
    byName.get(name)!.add(c.name);
  }
  return [...byName.entries()]
    .map(([name, set]) => ({
      name,
      classNames: [...set].sort((a, b) => a.localeCompare(b)),
    }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

function initials(name: string): string {
  const parts = name.split(/\s+/).filter(Boolean);
  if (parts.length === 0) {
    return "?";
  }
  if (parts.length === 1) {
    return parts[0]!.slice(0, 2).toUpperCase();
  }
  return `${parts[0]!.charAt(0)}${parts[parts.length - 1]!.charAt(0)}`.toUpperCase();
}

interface IInstructorsProps {
  classes: IPublicStoreClassView[];
}

export function Instructors({ classes }: IInstructorsProps): JSX.Element {
  const cards = useMemo(() => buildInstructorCards(classes), [classes]);

  if (cards.length === 0) {
    return <></>;
  }

  return (
    <section className="border-t border-slate-800/80 bg-slate-950/50 px-4 py-14 sm:py-16" id="instructors">
      <div className="mx-auto max-w-5xl">
        <h2 className="text-2xl font-semibold tracking-tight text-white sm:text-3xl">Instructores</h2>
        <p className="mt-2 max-w-2xl text-slate-400">
          El equipo que imparte las clases en este espacio.
        </p>
        <ul className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {cards.map((card) => (
            <li
              key={card.name}
              className="flex flex-col rounded-2xl border border-slate-800/90 bg-slate-900/40 p-5 shadow-sm"
            >
              <div className="flex items-center gap-4">
                <div
                  className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full text-sm font-bold text-white ring-2 ring-[color:var(--primary)]/40"
                  style={{ backgroundColor: "color-mix(in srgb, var(--secondary) 75%, #0f172a)" }}
                  aria-hidden
                >
                  {initials(card.name)}
                </div>
                <div className="min-w-0">
                  <p className="truncate font-semibold text-white">{card.name}</p>
                  <p className="text-xs text-slate-500">Instructor</p>
                </div>
              </div>
              <div className="mt-4 border-t border-slate-800/80 pt-4">
                <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Clases</p>
                <ul className="mt-2 flex flex-wrap gap-2">
                  {card.classNames.map((cn) => (
                    <li
                      key={cn}
                      className="rounded-full bg-slate-950/80 px-3 py-1 text-xs text-slate-300 ring-1 ring-slate-700/80"
                    >
                      {cn}
                    </li>
                  ))}
                </ul>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
