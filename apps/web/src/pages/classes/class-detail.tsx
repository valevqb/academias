import type {
  IBookingListItem,
  IClassDetail,
  IClassScheduleApi,
} from "@gym-platform/types";
import { Button } from "@gym-platform/ui";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";

import * as bookingsApi from "@/api/endpoints/bookings";
import * as classesApi from "@/api/endpoints/classes";
import * as schedulesApi from "@/api/endpoints/schedules";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { DataTable, type IDataTableColumn } from "@/components/data-table";
import { FormModal } from "@/components/form-modal";
import { RoleGate } from "@/components/role-gate";
import { StatusBadge } from "@/components/status-badge";
import { appToast } from "@/components/toast";
import { useAuth } from "@/hooks/use-auth";
import { useTenantMerchantId } from "@/hooks/use-tenant-merchant-id";
import { getAxiosErrorMessage } from "@/lib/axios-error";
import { ScheduleModal } from "@/pages/classes/schedule-modal";

const DAY_LABEL: Record<number, string> = {
  0: "Dom",
  1: "Lun",
  2: "Mar",
  3: "Mié",
  4: "Jue",
  5: "Vie",
  6: "Sáb",
};

export function ClassDetailPage() {
  const { classId } = useParams<{ classId: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const tenantMerchantId = useTenantMerchantId();

  const superBlocked =
    user?.role === "SUPER_ADMIN" &&
    (tenantMerchantId == null || tenantMerchantId === "");

  const merchantQ = useMemo(
    () =>
      user?.role === "SUPER_ADMIN" && tenantMerchantId != null
        ? { merchantId: tenantMerchantId }
        : undefined,
    [user?.role, tenantMerchantId],
  );

  const [klass, setKlass] = useState<IClassDetail | null>(null);
  const [bookings, setBookings] = useState<IBookingListItem[]>([]);
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const loadClass = useCallback(async () => {
    if (classId == null || classId === "") {
      return;
    }
    if (superBlocked) {
      setKlass(null);
      return;
    }
    try {
      const c = await classesApi.getClass(classId, merchantQ);
      setKlass(c);
    } catch (e: unknown) {
      appToast.error(getAxiosErrorMessage(e, "No se pudo cargar la clase"));
      setKlass(null);
    }
  }, [classId, merchantQ, superBlocked]);

  const loadBookings = useCallback(async () => {
    if (classId == null || classId === "") {
      return;
    }
    if (superBlocked) {
      setBookings([]);
      return;
    }
    try {
      const res = await bookingsApi.listBookings({
        classId,
        limit: 200,
        merchantId: merchantQ?.merchantId,
      });
      setBookings(res.data);
    } catch (e: unknown) {
      appToast.error(getAxiosErrorMessage(e, "No se pudieron cargar reservas"));
      setBookings([]);
    }
  }, [classId, merchantQ, superBlocked]);

  const loadAll = useCallback(async () => {
    setLoading(true);
    if (superBlocked) {
      setKlass(null);
      setBookings([]);
      setLoading(false);
      return;
    }
    await loadClass();
    await loadBookings();
    setLoading(false);
  }, [loadClass, loadBookings, superBlocked]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const bookingsByDate = useMemo(() => {
    const map = new Map<string, IBookingListItem[]>();
    for (const b of bookings) {
      const list = map.get(b.date) ?? [];
      list.push(b);
      map.set(b.date, list);
    }
    return [...map.entries()].sort(([a], [b]) => (a < b ? 1 : a > b ? -1 : 0));
  }, [bookings]);

  const scheduleRows: IClassScheduleApi[] = klass?.schedules ?? [];

  const schColumns: IDataTableColumn<IClassScheduleApi>[] = [
    {
      id: "day",
      header: "Día",
      cell: (s) => DAY_LABEL[s.dayOfWeek] ?? String(s.dayOfWeek),
    },
    {
      id: "time",
      header: "Hora",
      cell: (s) => `${s.startTime}–${s.endTime}`,
    },
    {
      id: "valid",
      header: "Vigencia",
      cell: (s) =>
        `${s.validFrom.slice(0, 10)} → ${s.validUntil?.slice(0, 10) ?? "∞"}`,
    },
    {
      id: "actions",
      header: "",
      cell: (s) => (
        <RoleGate roles={["SUPER_ADMIN", "MERCHANT_ADMIN", "CO_ADMIN"]}>
          <Button
            type="button"
            className="rounded bg-red-900/40 px-2 py-1 text-xs text-red-200 hover:bg-red-900/60"
            onClick={() => {
              setDeleteId(s.id);
            }}
          >
            Eliminar
          </Button>
        </RoleGate>
      ),
    },
  ];

  const listSearch =
    tenantMerchantId != null
      ? `?merchantId=${encodeURIComponent(tenantMerchantId)}`
      : "";

  if (classId == null || classId === "") {
    return <div className="p-6 text-slate-400">Clase no especificada.</div>;
  }

  return (
    <div className="p-6">
      <div className="mb-6 flex flex-wrap gap-4">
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
          to={`/classes${listSearch}`}
          className="text-sm text-indigo-400 hover:text-indigo-300"
        >
          Lista de clases
        </Link>
      </div>

      {loading ? (
        <p className="text-slate-500">Cargando…</p>
      ) : superBlocked ? (
        <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-amber-200">
          Como superadministrador, abre esta clase desde la lista con una
          organización seleccionada o añade{" "}
          <code className="rounded bg-slate-900 px-1">?merchantId=UUID</code> en
          la URL.
        </div>
      ) : klass == null ? (
        <p className="text-slate-400">No se encontró la clase o no tienes acceso.</p>
      ) : (
        <>
          <div className="mb-8 rounded-lg border border-slate-800 bg-slate-900/40 p-6">
            <h1 className="text-2xl font-semibold text-slate-100">{klass.name}</h1>
            <p className="mt-2 text-slate-400">{klass.description}</p>
            <dl className="mt-4 grid gap-2 text-sm sm:grid-cols-3">
              <div>
                <dt className="text-slate-500">Cupo</dt>
                <dd className="text-slate-200">{klass.capacity}</dd>
              </div>
              <div>
                <dt className="text-slate-500">Duración</dt>
                <dd className="text-slate-200">{klass.durationMinutes} min</dd>
              </div>
              <div>
                <dt className="text-slate-500">Estado</dt>
                <dd>
                  <StatusBadge kind="store" isActive={klass.isActive} />
                </dd>
              </div>
            </dl>
          </div>

          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-semibold text-slate-100">Horarios</h2>
            <RoleGate roles={["SUPER_ADMIN", "MERCHANT_ADMIN", "CO_ADMIN"]}>
              <Button
                type="button"
                className="rounded-md bg-indigo-600 px-3 py-1.5 text-sm text-white hover:bg-indigo-500"
                onClick={() => {
                  setScheduleOpen(true);
                }}
              >
                Nuevo horario
              </Button>
            </RoleGate>
          </div>
          <DataTable<IClassScheduleApi>
            columns={schColumns}
            rows={scheduleRows}
            getRowId={(s) => s.id}
            searchValue=""
            onSearchChange={() => {}}
            showSearch={false}
            enablePagination={false}
            page={1}
            pageSize={Math.max(scheduleRows.length, 1)}
            totalRows={scheduleRows.length}
            onPageChange={() => {}}
            emptyMessage="Sin horarios definidos."
          />

          <h2 className="mb-4 mt-10 text-lg font-semibold text-slate-100">
            Reservas por día
          </h2>
          {bookingsByDate.length === 0 ? (
            <p className="text-sm text-slate-500">Sin reservas para esta clase.</p>
          ) : (
            <div className="space-y-6">
              {bookingsByDate.map(([date, list]) => (
                <div
                  key={date}
                  className="rounded-lg border border-slate-800 bg-slate-900/30 p-4"
                >
                  <h3 className="mb-2 font-medium text-indigo-300">{date}</h3>
                  <ul className="space-y-1 text-sm text-slate-300">
                    {list.map((b) => (
                      <li key={b.id} className="flex flex-wrap items-center gap-2">
                        <StatusBadge kind="booking" status={b.status} />
                        <Link
                          to={`/bookings/${b.id}${listSearch}`}
                          className="text-indigo-400 hover:text-indigo-300"
                        >
                          Ver reserva
                        </Link>
                        <span className="font-mono text-xs text-slate-500">
                          {b.clientId.slice(0, 8)}…
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      <FormModal
        open={scheduleOpen}
        onOpenChange={setScheduleOpen}
        title="Nuevo horario"
      >
        {classId != null ? (
          <ScheduleModal
            classId={classId}
            merchantQuery={merchantQ}
            onCancel={() => {
              setScheduleOpen(false);
            }}
            onSuccess={() => {
              appToast.success("Horario creado");
              setScheduleOpen(false);
              void loadAll();
            }}
          />
        ) : null}
      </FormModal>

      <ConfirmDialog
        open={deleteId != null}
        onOpenChange={(o) => {
          if (!o) {
            setDeleteId(null);
          }
        }}
        title="¿Eliminar este horario?"
        description="Las reservas existentes pueden quedar inconsistentes; revisa antes de borrar."
        confirmLabel="Eliminar"
        tone="danger"
        onConfirm={async () => {
          if (deleteId == null) {
            return;
          }
          try {
            await schedulesApi.deleteSchedule(deleteId, merchantQ);
            appToast.success("Horario eliminado");
            setDeleteId(null);
            void loadAll();
          } catch (e: unknown) {
            appToast.error(getAxiosErrorMessage(e, "No se pudo eliminar"));
          }
        }}
      />
    </div>
  );
}
