import type { IPublicStoreClassView } from "@gym-platform/types";
import { useMemo } from "react";

import { buildWeeklyScheduleGrid, WEEKDAY_COLUMNS } from "@/lib/schedule-utils";

interface IScheduleProps {
  classes: IPublicStoreClassView[];
  timezone: string;
}

function formatTimeRange(start: string, end: string): string {
  return `${start} – ${end}`;
}

export function Schedule({ classes, timezone }: IScheduleProps): JSX.Element {
  const grid = useMemo(
    () => buildWeeklyScheduleGrid(classes, new Date()),
    [classes]
  );

  const hasAny = WEEKDAY_COLUMNS.some((c) => (grid.get(c.day)?.length ?? 0) > 0);

  return (
    <section className="border-t border-slate-800/80 bg-slate-950 px-4 py-14 sm:py-16" id="schedule">
      <div className="mx-auto max-w-6xl">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <h2 className="text-2xl font-semibold tracking-tight text-white sm:text-3xl">Horario semanal</h2>
          <p className="text-sm text-slate-400">Zona horaria: {timezone}</p>
        </div>

        {!hasAny ? (
          <p className="mt-8 rounded-xl border border-slate-800 bg-slate-900/40 p-6 text-center text-slate-400">
            Próximamente publicaremos el horario de clases.
          </p>
        ) : (
          <div className="mt-8 overflow-x-auto pb-2">
            <div className="flex min-w-[720px] gap-3">
              {WEEKDAY_COLUMNS.map((col) => {
                const items = grid.get(col.day) ?? [];
                return (
                  <div
                    key={col.day}
                    className="flex min-w-0 flex-1 flex-col rounded-xl border border-slate-800/90 bg-slate-900/35"
                  >
                    <div
                      className="border-b border-slate-800/90 px-3 py-3 text-center"
                      style={{ backgroundColor: "color-mix(in srgb, var(--primary) 22%, transparent)" }}
                    >
                      <span className="text-xs font-medium uppercase tracking-wider text-slate-400">
                        {col.short}
                      </span>
                      <p className="mt-0.5 text-sm font-semibold text-white">{col.label}</p>
                    </div>
                    <ul className="flex flex-col gap-2 p-2">
                      {items.map((item, idx) => (
                        <li
                          key={`${col.day}-${item.className}-${item.startTime}-${idx}`}
                          className="rounded-lg border border-slate-800/80 bg-slate-950/80 p-3 shadow-sm"
                        >
                          <p className="text-xs font-medium text-[color:var(--primary)]">
                            {formatTimeRange(item.startTime, item.endTime)}
                          </p>
                          <p className="mt-1 font-semibold leading-snug text-white">{item.className}</p>
                          {item.instructorName != null && item.instructorName !== "" ? (
                            <p className="mt-1 text-xs text-slate-400">Con {item.instructorName}</p>
                          ) : null}
                          <p className="mt-2 text-xs text-slate-500">
                            {item.capacity}{" "}
                            {item.capacity === 1 ? "plaza (cupo máx.)" : "plazas (cupo máx.)"}
                          </p>
                        </li>
                      ))}
                    </ul>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
