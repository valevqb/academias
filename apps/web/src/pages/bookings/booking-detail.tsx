import type { UserRole } from "@gym-platform/types";
import { Button } from "@gym-platform/ui";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";

import * as bookingsApi from "@/api/endpoints/bookings";
import { RoleGate } from "@/components/role-gate";
import { StatusBadge } from "@/components/status-badge";
import { appToast } from "@/components/toast";
import { useAuth } from "@/hooks/use-auth";
import { getAxiosErrorMessage } from "@/lib/axios-error";

const STAFF_ROLES: readonly UserRole[] = [
  "SUPER_ADMIN",
  "MERCHANT_ADMIN",
  "CO_ADMIN",
  "INSTRUCTOR",
];

const DAY_LABELS = [
  "Dom",
  "Lun",
  "Mar",
  "Mié",
  "Jue",
  "Vie",
  "Sáb",
] as const;

export function BookingDetailPage() {
  const { bookingId } = useParams<{ bookingId: string }>();
  const [searchParams] = useSearchParams();
  const { user } = useAuth();

  const [isLoading, setIsLoading] = useState(true);
  const [isMutating, setIsMutating] = useState(false);
  const [detail, setDetail] = useState<
    Awaited<ReturnType<typeof bookingsApi.getBookingDetail>> | null
  >(null);

  const merchantIdParam = searchParams.get("merchantId");
  const scopeParams = useMemo(
    () =>
      user?.role === "SUPER_ADMIN" &&
      merchantIdParam != null &&
      merchantIdParam !== ""
        ? { merchantId: merchantIdParam }
        : undefined,
    [user?.role, merchantIdParam],
  );

  const load = useCallback(async () => {
    if (bookingId == null || bookingId === "") {
      setDetail(null);
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    try {
      const d = await bookingsApi.getBookingDetail(bookingId, scopeParams);
      setDetail(d);
    } catch (e: unknown) {
      appToast.error(getAxiosErrorMessage(e, "No se pudo cargar la reserva"));
      setDetail(null);
    } finally {
      setIsLoading(false);
    }
  }, [bookingId, scopeParams]);

  useEffect(() => {
    void load();
  }, [load]);

  const canCancel =
    detail != null &&
    user != null &&
    detail.booking.status === "CONFIRMED" &&
    (STAFF_ROLES.includes(user.role) ||
      (user.role === "CLIENT" && detail.booking.clientId === user.id));

  const handleCancel = async () => {
    if (bookingId == null || detail == null) {
      return;
    }
    setIsMutating(true);
    try {
      await bookingsApi.cancelBooking(bookingId, scopeParams);
      appToast.success("Reserva cancelada");
      await load();
    } catch (e: unknown) {
      appToast.error(getAxiosErrorMessage(e, "No se pudo cancelar"));
    } finally {
      setIsMutating(false);
    }
  };

  const handleStatus = async (status: "NO_SHOW" | "COMPLETED") => {
    if (bookingId == null) {
      return;
    }
    setIsMutating(true);
    try {
      await bookingsApi.patchBookingStatus(bookingId, { status }, scopeParams);
      appToast.success("Estado actualizado");
      await load();
    } catch (e: unknown) {
      appToast.error(getAxiosErrorMessage(e, "No se pudo actualizar el estado"));
    } finally {
      setIsMutating(false);
    }
  };

  if (isLoading) {
    return (
      <div className="p-6 text-slate-400">Cargando reserva…</div>
    );
  }

  if (detail == null) {
    return (
      <div className="p-6">
        <p className="text-slate-400">Reserva no encontrada.</p>
        <Link to="/bookings" className="mt-4 inline-block text-indigo-400">
          Volver al listado
        </Link>
      </div>
    );
  }

  const { booking, class: classInfo, store, client, schedule } = detail;
  const dow = schedule.dayOfWeek;
  const dayLabel =
    dow >= 0 && dow < DAY_LABELS.length ? DAY_LABELS[dow] : String(dow);

  const listLink =
    user?.role === "SUPER_ADMIN" && merchantIdParam != null
      ? `/bookings?merchantId=${encodeURIComponent(merchantIdParam)}`
      : "/bookings";

  return (
    <div className="p-6">
      <div className="mb-6">
        <Link
          to={listLink}
          className="text-sm text-slate-400 hover:text-slate-200"
        >
          ← Reservas
        </Link>
        <h1 className="mt-2 text-2xl font-semibold text-slate-100">
          Reserva · {classInfo.name}
        </h1>
      </div>

      <div className="grid max-w-2xl gap-4 rounded-lg border border-slate-800 bg-slate-900/40 p-6">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-slate-400">Estado</span>
          <StatusBadge kind="booking" status={booking.status} />
        </div>
        <Row label="Fecha" value={booking.date} />
        <Row label="Tienda" value={store.name} />
        <Row label="Clase" value={classInfo.name} />
        <Row
          label="Horario"
          value={`${dayLabel} ${schedule.startTime}–${schedule.endTime}`}
        />
        <Row label="Cliente" value={`${client.name} (${client.email})`} />
      </div>

      <div className="mt-6 flex flex-wrap gap-3">
        {canCancel ? (
          <Button
            type="button"
            disabled={isMutating}
            className="rounded-md bg-rose-600 px-4 py-2 text-white hover:bg-rose-500 disabled:opacity-50"
            onClick={() => {
              void handleCancel();
            }}
          >
            Cancelar reserva
          </Button>
        ) : null}

        <RoleGate roles={STAFF_ROLES}>
          {booking.status === "CONFIRMED" ? (
            <>
              <Button
                type="button"
                disabled={isMutating}
                className="rounded-md bg-slate-700 px-4 py-2 text-slate-100 hover:bg-slate-600 disabled:opacity-50"
                onClick={() => {
                  void handleStatus("NO_SHOW");
                }}
              >
                Marcar no asistió
              </Button>
              <Button
                type="button"
                disabled={isMutating}
                className="rounded-md bg-emerald-700 px-4 py-2 text-white hover:bg-emerald-600 disabled:opacity-50"
                onClick={() => {
                  void handleStatus("COMPLETED");
                }}
              >
                Marcar completada
              </Button>
            </>
          ) : null}
        </RoleGate>
      </div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-0.5 sm:flex-row sm:items-baseline sm:gap-3">
      <span className="min-w-[120px] text-sm text-slate-500">{label}</span>
      <span className="text-slate-100">{value}</span>
    </div>
  );
}
