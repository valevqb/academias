import type {
  IClassListItem,
  IStore,
  IWeeklyScheduleEntry,
  IWeeklyScheduleView,
} from "@gym-platform/types";
import { Button } from "@gym-platform/ui";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";

import * as classesApi from "@/api/endpoints/classes";
import * as storesApi from "@/api/endpoints/stores";
import { DataTable, type IDataTableColumn } from "@/components/data-table";
import { StatusBadge } from "@/components/status-badge";
import { appToast } from "@/components/toast";
import { useAuth } from "@/hooks/use-auth";
import { useTenantMerchantId } from "@/hooks/use-tenant-merchant-id";
import { getAxiosErrorMessage } from "@/lib/axios-error";
import { formatWeekInputValue } from "@/lib/iso-week";

const WEEK_BLOCKS: { key: keyof IWeeklyScheduleView; label: string }[] = [
  { key: "monday", label: "Lunes" },
  { key: "tuesday", label: "Martes" },
  { key: "wednesday", label: "Miércoles" },
  { key: "thursday", label: "Jueves" },
  { key: "friday", label: "Viernes" },
  { key: "saturday", label: "Sábado" },
  { key: "sunday", label: "Domingo" },
];

function formatScheduleEntry(e: IWeeklyScheduleEntry): string {
  const t = `${e.schedule.startTime}–${e.schedule.endTime}`;
  return `${e.class.name} · ${t} · ${e.instructor.name}`;
}

export function StoreDetailPage() {
  const { storeId } = useParams<{ storeId: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const tenantMerchantId = useTenantMerchantId();

  const [store, setStore] = useState<IStore | null>(null);
  const [classes, setClasses] = useState<IClassListItem[]>([]);
  const [week, setWeek] = useState(() => formatWeekInputValue(new Date()));
  const [schedule, setSchedule] = useState<IWeeklyScheduleView | null>(null);
  const [loadingStore, setLoadingStore] = useState(true);
  const [loadingClasses, setLoadingClasses] = useState(true);
  const [loadingSchedule, setLoadingSchedule] = useState(true);

  const superBlocked =
    user?.role === "SUPER_ADMIN" &&
    (tenantMerchantId == null || tenantMerchantId === "");

  const scopeParams = useMemo(
    () =>
      user?.role === "SUPER_ADMIN" && tenantMerchantId != null
        ? { merchantId: tenantMerchantId }
        : undefined,
    [tenantMerchantId, user?.role],
  );

  const loadStore = useCallback(async () => {
    if (storeId == null || storeId === "" || superBlocked) {
      setStore(null);
      setLoadingStore(false);
      return;
    }
    setLoadingStore(true);
    try {
      const s = await storesApi.getStore(storeId, scopeParams);
      setStore(s);
    } catch (e: unknown) {
      appToast.error(getAxiosErrorMessage(e, "No se pudo cargar la tienda"));
      setStore(null);
    } finally {
      setLoadingStore(false);
    }
  }, [storeId, superBlocked, scopeParams]);

  const loadClasses = useCallback(async () => {
    if (storeId == null || storeId === "" || superBlocked) {
      setClasses([]);
      setLoadingClasses(false);
      return;
    }
    setLoadingClasses(true);
    try {
      const list = await classesApi.listClasses({
        storeId,
        ...scopeParams,
      });
      setClasses(list);
    } catch (e: unknown) {
      appToast.error(getAxiosErrorMessage(e, "No se pudieron cargar las clases"));
      setClasses([]);
    } finally {
      setLoadingClasses(false);
    }
  }, [storeId, superBlocked, scopeParams]);

  const loadSchedule = useCallback(async () => {
    if (storeId == null || storeId === "" || superBlocked) {
      setSchedule(null);
      setLoadingSchedule(false);
      return;
    }
    setLoadingSchedule(true);
    try {
      const view = await storesApi.getStoreWeeklySchedule(
        storeId,
        week,
        scopeParams,
      );
      setSchedule(view);
    } catch (e: unknown) {
      appToast.error(
        getAxiosErrorMessage(e, "No se pudo cargar el horario semanal"),
      );
      setSchedule(null);
    } finally {
      setLoadingSchedule(false);
    }
  }, [storeId, week, superBlocked, scopeParams]);

  useEffect(() => {
    void loadStore();
  }, [loadStore]);

  useEffect(() => {
    void loadClasses();
  }, [loadClasses]);

  useEffect(() => {
    void loadSchedule();
  }, [loadSchedule]);

  const classColumns: IDataTableColumn<IClassListItem>[] = [
    {
      id: "name",
      header: "Clase",
      cell: (c) => c.name,
    },
    {
      id: "instructor",
      header: "Instructor/a",
      cell: (c) => c.instructorName,
    },
    {
      id: "capacity",
      header: "Cupo",
      cell: (c) => String(c.capacity),
    },
    {
      id: "duration",
      header: "Duración (min)",
      cell: (c) => String(c.durationMinutes),
    },
    {
      id: "active",
      header: "Activa",
      cell: (c) => <StatusBadge kind="store" isActive={c.isActive} />,
    },
  ];

  const searchSuffix =
    user?.role === "SUPER_ADMIN" && tenantMerchantId != null
      ? `?merchantId=${encodeURIComponent(tenantMerchantId)}`
      : "";

  if (storeId == null || storeId === "") {
    return <div className="p-6 text-slate-400">Tienda no especificada.</div>;
  }

  return (
    <div className="p-6">
      <div className="mb-6 flex flex-wrap items-center gap-4">
        <Button
          type="button"
          className="rounded-md border border-slate-700 bg-transparent px-3 py-1.5 text-sm text-slate-200 hover:bg-slate-800"
          onClick={() => {
            navigate(-1);
          }}
        >
          ← Volver
        </Button>
        <Link
          to={`/stores${searchSuffix}`}
          className="text-sm text-indigo-400 hover:text-indigo-300"
        >
          Lista de tiendas
        </Link>
      </div>

      {superBlocked ? (
        <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-amber-200">
          Falta el parámetro{" "}
          <code className="rounded bg-slate-900 px-1">merchantId</code> en la URL
          para operar como superadministrador.
        </div>
      ) : null}

      {loadingStore || store == null ? (
        <p className="text-slate-500">Cargando tienda…</p>
      ) : (
        <>
          <div className="mb-8 rounded-lg border border-slate-800 bg-slate-900/40 p-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <h1 className="text-2xl font-semibold text-slate-100">
                  {store.name}
                </h1>
                <p className="mt-1 font-mono text-sm text-slate-500">
                  {store.slug}
                </p>
              </div>
              <StatusBadge kind="store" isActive={store.isActive} />
            </div>
            <dl className="mt-6 grid gap-4 sm:grid-cols-2">
              <div>
                <dt className="text-xs font-medium uppercase text-slate-500">
                  Dirección
                </dt>
                <dd className="mt-1 text-slate-200">{store.address}</dd>
              </div>
              <div>
                <dt className="text-xs font-medium uppercase text-slate-500">
                  Contacto
                </dt>
                <dd className="mt-1 text-slate-200">
                  {store.phone} · {store.email}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium uppercase text-slate-500">
                  Zona horaria
                </dt>
                <dd className="mt-1 text-slate-200">{store.timezone}</dd>
              </div>
            </dl>
          </div>

          <h2 className="mb-4 text-lg font-semibold text-slate-100">Clases</h2>
          <DataTable<IClassListItem>
            columns={classColumns}
            rows={classes}
            getRowId={(c) => c.id}
            searchValue=""
            onSearchChange={() => {}}
            showSearch={false}
            enablePagination={false}
            page={1}
            pageSize={Math.max(classes.length, 1)}
            totalRows={classes.length}
            onPageChange={() => {}}
            isLoading={loadingClasses}
            emptyMessage="No hay clases en esta tienda."
          />

          <h2 className="mb-4 mt-10 text-lg font-semibold text-slate-100">
            Horarios (semana)
          </h2>
          <div className="mb-4 flex flex-wrap items-center gap-3">
            <label htmlFor="store-week" className="text-sm text-slate-400">
              Semana ISO
            </label>
            <input
              id="store-week"
              type="week"
              value={week}
              onChange={(e) => {
                setWeek(e.target.value);
              }}
              className="rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 outline-none ring-indigo-500 focus:ring-2"
            />
          </div>
          {loadingSchedule ? (
            <p className="text-slate-500">Cargando horario…</p>
          ) : schedule == null ? (
            <p className="text-slate-500">Sin datos de horario.</p>
          ) : (
            <div className="space-y-6">
              {WEEK_BLOCKS.map(({ key, label }) => {
                const entries = schedule[key];
                return (
                  <div
                    key={key}
                    className="rounded-lg border border-slate-800 bg-slate-900/40 p-4"
                  >
                    <h3 className="text-sm font-semibold text-indigo-300">
                      {label}
                    </h3>
                    {entries.length === 0 ? (
                      <p className="mt-2 text-sm text-slate-500">
                        Sin sesiones esta semana.
                      </p>
                    ) : (
                      <ul className="mt-2 list-inside list-disc space-y-1 text-sm text-slate-300">
                        {entries.map((en) => (
                          <li key={en.schedule.id}>{formatScheduleEntry(en)}</li>
                        ))}
                      </ul>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}
    </div>
  );
}
