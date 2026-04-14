import type {
  IWeeklyScheduleEntry,
  IWeeklyScheduleView,
} from "@gym-platform/types";
import { useCallback, useEffect, useMemo, useState } from "react";

import * as bookingsApi from "@/api/endpoints/bookings";
import * as storesApi from "@/api/endpoints/stores";
import { CapacityBadge } from "@/components/capacity-badge";
import { appToast } from "@/components/toast";
import { WeekPicker } from "@/components/week-picker";
import { useAuth } from "@/hooks/use-auth";
import { useTenantMerchantId } from "@/hooks/use-tenant-merchant-id";
import { getAxiosErrorMessage } from "@/lib/axios-error";
import { formatWeekInputValue } from "@/lib/iso-week";
import { formatWeekdayLabel, getWeekDateStringsIso } from "@/lib/week-dates";

const DAY_COLUMNS: { key: keyof IWeeklyScheduleView; label: string }[] = [
  { key: "monday", label: "Lun" },
  { key: "tuesday", label: "Mar" },
  { key: "wednesday", label: "Mié" },
  { key: "thursday", label: "Jue" },
  { key: "friday", label: "Vie" },
  { key: "saturday", label: "Sáb" },
  { key: "sunday", label: "Dom" },
];

/** Minutos desde medianoche. */
function toMinutes(t: string): number {
  const parts = t.split(":");
  const h = Number(parts[0]);
  const m = Number(parts[1] ?? 0);
  if (Number.isNaN(h) || Number.isNaN(m)) {
    return 0;
  }
  return h * 60 + m;
}

const START_MIN = 7 * 60;
const END_MIN = 22 * 60;
const RANGE_MIN = END_MIN - START_MIN;

export function WeeklySchedulePage() {
  const { user } = useAuth();
  const tenantMerchantId = useTenantMerchantId();

  const [stores, setStores] = useState<{ id: string; name: string }[]>([]);
  const [storeId, setStoreId] = useState("");
  const [week, setWeek] = useState(() => formatWeekInputValue(new Date()));
  const [view, setView] = useState<IWeeklyScheduleView | null>(null);
  const [loadingSchedule, setLoadingSchedule] = useState(true);
  const [bookingFilled, setBookingFilled] = useState<Map<string, number>>(
    () => new Map(),
  );

  const merchantQ = useMemo(
    () =>
      user?.role === "SUPER_ADMIN" && tenantMerchantId != null
        ? { merchantId: tenantMerchantId }
        : undefined,
    [user?.role, tenantMerchantId],
  );

  const superBlocked =
    user?.role === "SUPER_ADMIN" &&
    (tenantMerchantId == null || tenantMerchantId === "");

  const weekDates = useMemo(() => {
    try {
      return getWeekDateStringsIso(week);
    } catch {
      return [];
    }
  }, [week]);

  const loadStores = useCallback(async () => {
    if (superBlocked || user == null) {
      return;
    }
    try {
      const list = await storesApi.listStores(
        user.role === "SUPER_ADMIN" && tenantMerchantId != null
          ? { merchantId: tenantMerchantId }
          : undefined,
      );
      setStores(list.map((s) => ({ id: s.id, name: s.name })));
    } catch (e: unknown) {
      appToast.error(getAxiosErrorMessage(e, "No se pudieron cargar tiendas"));
      setStores([]);
    }
  }, [superBlocked, tenantMerchantId, user]);

  useEffect(() => {
    void loadStores();
  }, [loadStores]);

  useEffect(() => {
    if (stores.length === 0) {
      setStoreId("");
      return;
    }
    setStoreId((prev) => {
      if (prev !== "" && stores.some((s) => s.id === prev)) {
        return prev;
      }
      const preferred = user?.storeIds.find((id) =>
        stores.some((s) => s.id === id),
      );
      return preferred ?? stores[0]?.id ?? "";
    });
  }, [stores, user?.storeIds]);

  const loadSchedule = useCallback(async () => {
    if (storeId === "" || superBlocked) {
      setView(null);
      setLoadingSchedule(false);
      return;
    }
    setLoadingSchedule(true);
    try {
      const v = await storesApi.getStoreWeeklySchedule(
        storeId,
        week,
        merchantQ,
      );
      setView(v);
    } catch (e: unknown) {
      appToast.error(
        getAxiosErrorMessage(e, "No se pudo cargar el horario semanal"),
      );
      setView(null);
    } finally {
      setLoadingSchedule(false);
    }
  }, [storeId, week, superBlocked, merchantQ]);

  useEffect(() => {
    void loadSchedule();
  }, [loadSchedule]);

  const loadBookingCounts = useCallback(async () => {
    if (storeId === "" || weekDates.length === 0 || superBlocked) {
      setBookingFilled(new Map());
      return;
    }
    try {
      const pages = await Promise.all(
        weekDates.map((date) =>
          bookingsApi.listBookings({
            storeId,
            date,
            limit: 500,
            page: 1,
            merchantId: merchantQ?.merchantId,
          }),
        ),
      );
      const m = new Map<string, number>();
      for (let i = 0; i < weekDates.length; i += 1) {
        const date = weekDates[i];
        for (const b of pages[i]?.data ?? []) {
          if (b.status !== "CONFIRMED") {
            continue;
          }
          const k = `${date}:${b.classScheduleId}`;
          m.set(k, (m.get(k) ?? 0) + 1);
        }
      }
      setBookingFilled(m);
    } catch (e: unknown) {
      appToast.error(
        getAxiosErrorMessage(e, "No se pudieron cargar ocupación"),
      );
      setBookingFilled(new Map());
    }
  }, [storeId, weekDates, superBlocked, merchantQ]);

  useEffect(() => {
    void loadBookingCounts();
  }, [loadBookingCounts]);

  const filterForInstructor = useCallback(
    (entries: IWeeklyScheduleEntry[]) => {
      if (user == null || user.role !== "INSTRUCTOR") {
        return entries;
      }
      return entries.filter((e) => e.instructor.id === user.id);
    },
    [user],
  );

  const hourRows = useMemo(() => {
    const out: number[] = [];
    for (let h = 7; h < 22; h += 1) {
      out.push(h);
    }
    return out;
  }, []);

  const timelinePx = 720;
  const hourCount = hourRows.length;

  return (
    <div className="p-6">
      <h1 className="mb-6 text-2xl font-semibold text-slate-100">
        Horario semanal
      </h1>

      {superBlocked ? (
        <div className="mb-4 rounded-lg border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-amber-200">
          Añade <code className="rounded bg-slate-900 px-1">?merchantId=</code>{" "}
          en la URL para cargar tiendas y horarios.
        </div>
      ) : null}

      <div className="mb-6 flex flex-wrap items-end gap-4">
        <div>
          <label
            htmlFor="schedule-store"
            className="block text-sm font-medium text-slate-300"
          >
            Tienda
          </label>
          <select
            id="schedule-store"
            value={storeId}
            onChange={(e) => {
              setStoreId(e.target.value);
            }}
            className="mt-1 min-w-[200px] rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100"
          >
            <option value="">Selecciona tienda</option>
            {stores.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </div>
        <WeekPicker
          label="Semana"
          value={week}
          onChange={(w) => {
            setWeek(w);
          }}
        />
      </div>

      {loadingSchedule || view == null ? (
        <p className="text-slate-400">Cargando…</p>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-slate-800 bg-slate-900/30">
          <div className="min-w-[780px]">
            <div className="flex border-b border-slate-800">
              <div className="w-10 shrink-0" aria-hidden />
              {DAY_COLUMNS.map((col, i) => (
                <div
                  key={col.key}
                  className="min-w-0 flex-1 border-l border-slate-800 px-1 py-2 text-center text-xs font-medium text-slate-300"
                >
                  <div>{col.label}</div>
                  <div className="text-slate-500">
                    {weekDates[i] != null
                      ? formatWeekdayLabel(weekDates[i])
                      : ""}
                  </div>
                </div>
              ))}
            </div>

            <div className="flex">
              <div
                className="flex w-10 shrink-0 flex-col border-r border-slate-800 text-[10px] text-slate-500"
                style={{ height: timelinePx }}
              >
                {hourRows.map((hour) => (
                  <div
                    key={hour}
                    className="flex flex-1 items-start justify-end pr-1 pt-0.5"
                  >
                    {String(hour).padStart(2, "0")}:00
                  </div>
                ))}
              </div>

              <div
                className="grid min-w-0 flex-1 grid-cols-7"
                style={{ height: timelinePx }}
              >
                {DAY_COLUMNS.map((col, dayIdx) => {
                  const dateStr = weekDates[dayIdx] ?? "";
                  const entries = filterForInstructor(view[col.key] ?? []);
                  return (
                    <div
                      key={col.key}
                      className="relative border-l border-slate-800 bg-slate-950/25"
                    >
                      {hourRows.map((hour, idx) => (
                        <div
                          key={hour}
                          className="pointer-events-none absolute left-0 right-0 border-t border-slate-800/50"
                          style={{ top: `${(idx / hourCount) * 100}%` }}
                        />
                      ))}
                      {entries.map((entry) => {
                        const sm = toMinutes(entry.schedule.startTime);
                        const em = toMinutes(entry.schedule.endTime);
                        if (em <= sm || sm >= END_MIN || em <= START_MIN) {
                          return null;
                        }
                        const clampedStart = Math.max(sm, START_MIN);
                        const clampedEnd = Math.min(em, END_MIN);
                        const topPct =
                          ((clampedStart - START_MIN) / RANGE_MIN) * 100;
                        const heightPct =
                          (Math.max(
                            ((clampedEnd - clampedStart) / RANGE_MIN) * 100,
                            5,
                          ));
                        const filled =
                          bookingFilled.get(`${dateStr}:${entry.schedule.id}`) ??
                          0;
                        return (
                          <div
                            key={`${entry.schedule.id}-${dateStr}`}
                            className="absolute left-0.5 right-0.5 z-[1] overflow-hidden rounded border border-indigo-500/35 bg-slate-900/95 p-1 text-[10px] shadow-md"
                            style={{
                              top: `${topPct}%`,
                              height: `${heightPct}%`,
                            }}
                          >
                            <div className="font-medium leading-tight text-slate-100">
                              {entry.class.name}
                            </div>
                            <div className="text-slate-500">
                              {entry.schedule.startTime}–
                              {entry.schedule.endTime}
                            </div>
                            <div className="mt-0.5">
                              <CapacityBadge
                                filled={filled}
                                capacity={entry.class.capacity}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
