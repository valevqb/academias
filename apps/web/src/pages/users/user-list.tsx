import type { IUser, UserRole } from "@gym-platform/types";
import { Button } from "@gym-platform/ui";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";

import * as storesApi from "@/api/endpoints/stores";
import * as usersApi from "@/api/endpoints/users";
import { DataTable, type IDataTableColumn } from "@/components/data-table";
import { FormModal } from "@/components/form-modal";
import { RoleGate } from "@/components/role-gate";
import { StatusBadge } from "@/components/status-badge";
import { appToast } from "@/components/toast";
import { useAuth } from "@/hooks/use-auth";
import { useTenantMerchantId } from "@/hooks/use-tenant-merchant-id";
import { getAxiosErrorMessage } from "@/lib/axios-error";
import { ROLE_LABELS } from "@/lib/role-labels";
import { UserForm } from "@/pages/users/user-form";

const PAGE_SIZE = 20;

const ROLE_FILTER: { value: string; label: string }[] = [
  { value: "", label: "Todos los roles" },
  {
    value: "MERCHANT_ADMIN",
    label: "Administrador de organización",
  },
  { value: "CO_ADMIN", label: "Co-administrador" },
  { value: "INSTRUCTOR", label: "Instructor/a" },
  { value: "CLIENT", label: "Cliente" },
];

export function UserListPage() {
  const { user } = useAuth();
  const tenantMerchantId = useTenantMerchantId();

  const [rows, setRows] = useState<IUser[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [searchInput, setSearchInput] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [roleFilter, setRoleFilter] = useState("");
  const [storeFilter, setStoreFilter] = useState("");
  const [stores, setStores] = useState<{ id: string; name: string }[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<IUser | null>(null);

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

  const loadStores = useCallback(async () => {
    if (superBlocked) {
      return;
    }
    try {
      const list = await storesApi.listStores(
        user?.role === "SUPER_ADMIN" && tenantMerchantId != null
          ? { merchantId: tenantMerchantId }
          : undefined,
      );
      setStores(list.map((s) => ({ id: s.id, name: s.name })));
    } catch {
      setStores([]);
    }
  }, [superBlocked, tenantMerchantId, user?.role]);

  const load = useCallback(async () => {
    if (superBlocked) {
      setRows([]);
      setTotal(0);
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    try {
      const res = await usersApi.listUsers({
        page,
        limit: PAGE_SIZE,
        search: searchTerm.trim() !== "" ? searchTerm.trim() : undefined,
        role: roleFilter !== "" ? roleFilter : undefined,
        storeId: storeFilter !== "" ? storeFilter : undefined,
        merchantId: merchantQ?.merchantId,
      });
      setRows(res.data);
      setTotal(res.meta.total);
    } catch (e: unknown) {
      appToast.error(getAxiosErrorMessage(e, "No se pudieron cargar usuarios"));
      setRows([]);
      setTotal(0);
    } finally {
      setIsLoading(false);
    }
  }, [page, searchTerm, roleFilter, storeFilter, superBlocked, merchantQ]);

  useEffect(() => {
    void loadStores();
  }, [loadStores]);

  useEffect(() => {
    void load();
  }, [load]);

  const storeOptions = stores.map((s) => ({ value: s.id, label: s.name }));

  const userDetailSearch =
    user?.role === "SUPER_ADMIN" && tenantMerchantId != null
      ? `?merchantId=${encodeURIComponent(tenantMerchantId)}`
      : "";

  const columns: IDataTableColumn<IUser>[] = [
    {
      id: "name",
      header: "Nombre",
      cell: (u) => (
        <Link
          to={`/users/${u.id}${userDetailSearch}`}
          className="font-medium text-indigo-300 hover:text-indigo-200"
        >
          {u.name}
        </Link>
      ),
    },
    { id: "email", header: "Correo", cell: (u) => u.email },
    {
      id: "role",
      header: "Rol",
      cell: (u) => ROLE_LABELS[u.role] ?? u.role,
    },
    {
      id: "stores",
      header: "Tiendas",
      cell: (u) => (
        <div className="flex max-w-[200px] flex-wrap gap-1">
          {u.storeIds.length === 0 ? (
            <span className="text-slate-500">—</span>
          ) : (
            u.storeIds.map((sid) => {
              const name = stores.find((s) => s.id === sid)?.name ?? sid.slice(0, 8);
              return (
                <span
                  key={sid}
                  className="rounded bg-slate-800 px-1.5 py-0.5 text-xs text-slate-300"
                >
                  {name}
                </span>
              );
            })
          )}
        </div>
      ),
    },
    {
      id: "status",
      header: "Estado",
      cell: (u) => <StatusBadge kind="store" isActive={u.isActive} />,
    },
    {
      id: "actions",
      header: "Acciones",
      className: "w-[100px]",
      cell: (u) => (
        <RoleGate roles={["SUPER_ADMIN", "MERCHANT_ADMIN"]}>
          <Button
            type="button"
            className="rounded bg-slate-800 px-2 py-1 text-xs text-slate-200 hover:bg-slate-700"
            onClick={() => {
              setEditing(u);
              setFormOpen(true);
            }}
          >
            Editar
          </Button>
        </RoleGate>
      ),
    },
  ];

  return (
    <div className="p-6">
      <div className="mb-6 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-2xl font-semibold text-slate-100">Usuarios</h1>
        <RoleGate roles={["SUPER_ADMIN", "MERCHANT_ADMIN"]}>
          <Button
            type="button"
            className="rounded-md bg-indigo-600 px-4 py-2 text-white hover:bg-indigo-500 disabled:opacity-40"
            disabled={superBlocked}
            onClick={() => {
              setEditing(null);
              setFormOpen(true);
            }}
          >
            Nuevo usuario
          </Button>
        </RoleGate>
      </div>

      {superBlocked ? (
        <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-amber-200">
          Añade <code className="rounded bg-slate-900 px-1">?merchantId=UUID</code>{" "}
          en la URL para listar usuarios de esa organización.
        </div>
      ) : null}

      <div className="mb-4 flex flex-wrap gap-3">
        <select
          value={roleFilter}
          onChange={(e) => {
            setPage(1);
            setRoleFilter(e.target.value);
          }}
          className="rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100"
        >
          {ROLE_FILTER.map((o) => (
            <option key={o.value || "all"} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        <select
          value={storeFilter}
          onChange={(e) => {
            setPage(1);
            setStoreFilter(e.target.value);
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
      </div>

      <DataTable<IUser>
        columns={columns}
        rows={rows}
        getRowId={(u) => u.id}
        searchPlaceholder="Buscar por nombre o correo…"
        searchValue={searchInput}
        onSearchChange={setSearchInput}
        onSearchSubmit={() => {
          setPage(1);
          setSearchTerm(searchInput);
        }}
        page={page}
        pageSize={PAGE_SIZE}
        totalRows={total}
        onPageChange={setPage}
        isLoading={isLoading}
      />

      <FormModal
        open={formOpen}
        onOpenChange={(o) => {
          setFormOpen(o);
          if (!o) {
            setEditing(null);
          }
        }}
        title={editing == null ? "Nuevo usuario" : "Editar usuario"}
      >
        {user != null ? (
          <UserForm
            mode={editing == null ? "create" : "edit"}
            user={editing}
            storeOptions={storeOptions}
            actorRole={user.role as UserRole}
            merchantQuery={merchantQ}
            onCancel={() => {
              setFormOpen(false);
              setEditing(null);
            }}
            onSuccess={() => {
              appToast.success(
                editing == null ? "Usuario creado" : "Usuario actualizado",
              );
              setFormOpen(false);
              setEditing(null);
              void load();
              void loadStores();
            }}
          />
        ) : null}
      </FormModal>
    </div>
  );
}
