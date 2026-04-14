import type { IBookingListItem } from "@gym-platform/types";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";

import * as bookingsApi from "@/api/endpoints/bookings";
import * as storesApi from "@/api/endpoints/stores";
import { DataTable, type IDataTableColumn } from "@/components/data-table";
import { StatusBadge } from "@/components/status-badge";
import { appToast } from "@/components/toast";
import { useAuth } from "@/hooks/use-auth";
import { useTenantMerchantId } from "@/hooks/use-tenant-merchant-id";
import { getAxiosErrorMessage } from "@/lib/axios-error";

const PAGE_SIZE = 20;

const STATUS_OPTS = [
  { value: "", label: "Todos" },
  { value: "CONFIRMED", label: "CONFIRMED" },
  { value: "CANCELLED", label: "CANCELLED" },
  { value: "NO_SHOW", label: "NO_SHOW" },
  { value: "COMPLETED", label: "COMPLETED" },
];

export function BookingListPage() {
  const { user } = useAuth();
  const tenantMerchantId = useTenantMerchantId();

  const [rows, setRows] = useState<IBookingListItem[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [stores, setStores] = useState<{ id: string; name: string }[]>([]);
  const [storeId, setStoreId] = useState("");
  const [date, setDate] = useState("");
  const [status, setStatus] = useState("");
  const [isLoading, setIsLoading] = useState(true);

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

  const storeNameById = useMemo(() => {
    const m = new Map<string, string>();
    for (const s of stores) {
      m.set(s.id, s.name);
    }
    return m;
  }, [stores]);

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
    } catch {
      setStores([]);
    }
  }, [superBlocked, tenantMerchantId, user]);

  const load = useCallback(async () => {
    if (superBlocked || user == null) {
      setRows([]);
      setTotal(0);
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    try {
      const res = await bookingsApi.listBookings({
        page,
        limit: PAGE_SIZE,
        storeId: storeId !== "" ? storeId : undefined,
        date: date !== "" ? date : undefined,
        status: status !== "" ? status : undefined,
        merchantId: merchantQ?.merchantId,
        clientId: user.role === "CLIENT" ? user.id : undefined,
      });
      setRows(res.data);
      setTotal(res.meta.total);
    } catch (e: unknown) {
      appToast.error(getAxiosErrorMessage(e, "No se pudieron cargar reservas"));
      setRows([]);
      setTotal(0);
    } finally {
      setIsLoading(false);
    }
  }, [page, storeId, date, status, superBlocked, merchantQ, user]);

  useEffect(() => {
    void loadStores();
  }, [loadStores]);

  useEffect(() => {
    void load();
  }, [load]);

  const detailSearch =
    user?.role === "SUPER_ADMIN" && tenantMerchantId != null
      ? `?merchantId=${encodeURIComponent(tenantMerchantId)}`
      : "";

  const columns: IDataTableColumn<IBookingListItem>[] = [
    { id: "date", header: "Fecha", cell: (b) => b.date },
    {
      id: "store",
      header: "Tienda",
      cell: (b) => storeNameById.get(b.storeId) ?? b.storeId.slice(0, 8),
    },
    {
      id: "class",
      header: "Clase",
      cell: (b) => (
        <Link
          to={`/classes/${b.class.id}${detailSearch}`}
          className="font-medium text-indigo-300 hover:text-indigo-200"
        >
          {b.class.name}
        </Link>
      ),
    },
    {
      id: "client",
      header: "Cliente",
      cell: (b) => (
        <span className="font-mono text-xs text-slate-400">{b.clientId}</span>
      ),
    },
    {
      id: "status",
      header: "Estado",
      cell: (b) => <StatusBadge kind="booking" status={b.status} />,
    },
    {
      id: "actions",
      header: "Acciones",
      className: "w-[100px]",
      cell: (b) => (
        <Link
          to={`/bookings/${b.id}${detailSearch}`}
          className="text-sm text-indigo-400 hover:text-indigo-300"
        >
          Detalle
        </Link>
      ),
    },
  ];

  const columnsClient: IDataTableColumn<IBookingListItem>[] = columns.filter(
    (c) => c.id !== "client",
  );

  return (
    <div className="p-6">
      <h1 className="mb-6 text-2xl font-semibold text-slate-100">Reservas</h1>

      {superBlocked ? (
        <div className="mb-4 rounded-lg border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-amber-200">
          Añade <code className="rounded bg-slate-900 px-1">?merchantId=</code> para
          ver reservas como superadministrador.
        </div>
      ) : null}

      {user?.role !== "CLIENT" ? (
        <div className="mb-4 flex flex-wrap gap-3">
          <select
            value={storeId}
            onChange={(e) => {
              setPage(1);
              setStoreId(e.target.value);
            }}
            className="rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100"
          >
            <option value="">Todas las tiendas</option>
            {stores.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
          <input
            type="date"
            value={date}
            onChange={(e) => {
              setPage(1);
              setDate(e.target.value);
            }}
            className="rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100"
          />
          <select
            value={status}
            onChange={(e) => {
              setPage(1);
              setStatus(e.target.value);
            }}
            className="rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100"
          >
            {STATUS_OPTS.map((o) => (
              <option key={o.value || "all"} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </div>
      ) : null}

      <DataTable<IBookingListItem>
        columns={user?.role === "CLIENT" ? columnsClient : columns}
        rows={rows}
        getRowId={(b) => b.id}
        searchValue=""
        onSearchChange={() => {}}
        showSearch={false}
        page={page}
        pageSize={PAGE_SIZE}
        totalRows={total}
        onPageChange={setPage}
        isLoading={isLoading}
      />
    </div>
  );
}
