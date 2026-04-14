import type {
  IBookingListItem,
  IClassListItem,
  IUser,
} from "@gym-platform/types";
import { Button } from "@gym-platform/ui";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";

import * as bookingsApi from "@/api/endpoints/bookings";
import * as classesApi from "@/api/endpoints/classes";
import * as usersApi from "@/api/endpoints/users";
import { DataTable, type IDataTableColumn } from "@/components/data-table";
import { StatusBadge } from "@/components/status-badge";
import { appToast } from "@/components/toast";
import { useAuth } from "@/hooks/use-auth";
import { getAxiosErrorMessage } from "@/lib/axios-error";
import { ROLE_LABELS } from "@/lib/role-labels";

export function UserDetailPage() {
  const { userId } = useParams<{ userId: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user: actor } = useAuth();

  const merchantId = searchParams.get("merchantId") ?? undefined;
  const merchantQ = useMemo(
    () =>
      actor?.role === "SUPER_ADMIN" && merchantId != null
        ? { merchantId }
        : undefined,
    [actor?.role, merchantId],
  );

  const [profile, setProfile] = useState<IUser | null>(null);
  const [bookings, setBookings] = useState<IBookingListItem[]>([]);
  const [classes, setClasses] = useState<IClassListItem[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (userId == null || userId === "") {
      return;
    }
    setLoading(true);
    try {
      const u = await usersApi.getUser(userId, merchantQ);
      setProfile(u);
      if (u.role === "CLIENT") {
        const res = await bookingsApi.listBookings({
          clientId: u.id,
          limit: 100,
          merchantId: merchantQ?.merchantId,
        });
        setBookings(res.data);
        setClasses([]);
      } else if (u.role === "INSTRUCTOR") {
        const list = await classesApi.listClasses({
          instructorId: u.id,
          merchantId: merchantQ?.merchantId,
        });
        setClasses(list);
        setBookings([]);
      } else {
        setBookings([]);
        setClasses([]);
      }
    } catch (e: unknown) {
      appToast.error(getAxiosErrorMessage(e, "No se pudo cargar el usuario"));
      setProfile(null);
    } finally {
      setLoading(false);
    }
  }, [userId, merchantQ]);

  useEffect(() => {
    void load();
  }, [load]);

  const bookingCols: IDataTableColumn<IBookingListItem>[] = [
    {
      id: "date",
      header: "Fecha",
      cell: (b) => b.date,
    },
    {
      id: "class",
      header: "Clase",
      cell: (b) => (
        <Link
          to={`/classes/${b.class.id}${merchantId != null ? `?merchantId=${encodeURIComponent(merchantId)}` : ""}`}
          className="text-indigo-300 hover:text-indigo-200"
        >
          {b.class.name}
        </Link>
      ),
    },
    {
      id: "status",
      header: "Estado",
      cell: (b) => <StatusBadge kind="booking" status={b.status} />,
    },
    {
      id: "actions",
      header: "",
      cell: (b) => (
        <Link
          to={`/bookings/${b.id}${merchantId != null ? `?merchantId=${encodeURIComponent(merchantId)}` : ""}`}
          className="text-xs text-indigo-400 hover:text-indigo-300"
        >
          Ver
        </Link>
      ),
    },
  ];

  const classCols: IDataTableColumn<IClassListItem>[] = [
    {
      id: "name",
      header: "Clase",
      cell: (c) => (
        <Link
          to={`/classes/${c.id}${merchantId != null ? `?merchantId=${encodeURIComponent(merchantId)}` : ""}`}
          className="text-indigo-300 hover:text-indigo-200"
        >
          {c.name}
        </Link>
      ),
    },
    { id: "store", header: "Tienda", cell: (c) => c.storeName },
    {
      id: "status",
      header: "Activa",
      cell: (c) => <StatusBadge kind="store" isActive={c.isActive} />,
    },
  ];

  if (userId == null || userId === "") {
    return <div className="p-6 text-slate-400">Usuario no especificado.</div>;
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
          to={`/users${merchantId != null ? `?merchantId=${encodeURIComponent(merchantId)}` : ""}`}
          className="text-sm text-indigo-400 hover:text-indigo-300"
        >
          Lista de usuarios
        </Link>
      </div>

      {loading || profile == null ? (
        <p className="text-slate-500">Cargando…</p>
      ) : (
        <>
          <div className="mb-8 rounded-lg border border-slate-800 bg-slate-900/40 p-6">
            <h1 className="text-2xl font-semibold text-slate-100">{profile.name}</h1>
            <p className="mt-1 text-slate-400">{profile.email}</p>
            <div className="mt-4 flex flex-wrap gap-3 text-sm">
              <span className="rounded bg-slate-800 px-2 py-1 font-mono text-slate-300">
                {ROLE_LABELS[profile.role] ?? profile.role}
              </span>
              <StatusBadge kind="store" isActive={profile.isActive} />
            </div>
          </div>

          {profile.role === "CLIENT" ? (
            <>
              <h2 className="mb-4 text-lg font-semibold text-slate-100">
                Reservas del cliente
              </h2>
              <DataTable<IBookingListItem>
                columns={bookingCols}
                rows={bookings}
                getRowId={(b) => b.id}
                searchValue=""
                onSearchChange={() => {}}
                showSearch={false}
                enablePagination={false}
                page={1}
                pageSize={Math.max(bookings.length, 1)}
                totalRows={bookings.length}
                onPageChange={() => {}}
                emptyMessage="Sin reservas."
              />
            </>
          ) : null}

          {profile.role === "INSTRUCTOR" ? (
            <>
              <h2 className="mb-4 text-lg font-semibold text-slate-100">
                Clases que imparte
              </h2>
              <DataTable<IClassListItem>
                columns={classCols}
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
                emptyMessage="Sin clases asignadas."
              />
            </>
          ) : null}
        </>
      )}
    </div>
  );
}
