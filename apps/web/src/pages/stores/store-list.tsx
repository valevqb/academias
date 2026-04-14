import type { IMerchant, IStore } from "@gym-platform/types";
import { Button } from "@gym-platform/ui";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";

import * as merchantsApi from "@/api/endpoints/merchants";
import * as storesApi from "@/api/endpoints/stores";
import { DataTable, type IDataTableColumn } from "@/components/data-table";
import { FormModal } from "@/components/form-modal";
import { RoleGate } from "@/components/role-gate";
import { StatusBadge } from "@/components/status-badge";
import { appToast } from "@/components/toast";
import { useAuth } from "@/hooks/use-auth";
import { useTenantMerchantId } from "@/hooks/use-tenant-merchant-id";
import { getAxiosErrorMessage } from "@/lib/axios-error";
import { StoreForm } from "@/pages/stores/store-form";

export function StoreListPage() {
  const { user } = useAuth();
  const [, setSearchParams] = useSearchParams();
  const tenantMerchantId = useTenantMerchantId();

  const [rows, setRows] = useState<IStore[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchInput, setSearchInput] = useState("");
  const [sortKey, setSortKey] = useState<string>("name");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<IStore | null>(null);
  const [orgChoices, setOrgChoices] = useState<IMerchant[]>([]);
  const [orgsLoading, setOrgsLoading] = useState(false);
  const [orgsError, setOrgsError] = useState<string | null>(null);

  const superAdminBlocked =
    user?.role === "SUPER_ADMIN" &&
    (tenantMerchantId == null || tenantMerchantId === "");

  const load = useCallback(async () => {
    if (superAdminBlocked) {
      setRows([]);
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    try {
      const list = await storesApi.listStores(
        user?.role === "SUPER_ADMIN" && tenantMerchantId != null
          ? { merchantId: tenantMerchantId }
          : undefined,
      );
      setRows(list);
    } catch (e: unknown) {
      appToast.error(getAxiosErrorMessage(e, "No se pudieron cargar las tiendas"));
      setRows([]);
    } finally {
      setIsLoading(false);
    }
  }, [superAdminBlocked, tenantMerchantId, user?.role]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (user?.role !== "SUPER_ADMIN" || !superAdminBlocked) {
      return;
    }
    let cancelled = false;
    setOrgsLoading(true);
    setOrgsError(null);
    void merchantsApi
      .listMerchants({ limit: 100, page: 1 })
      .then((res) => {
        if (!cancelled) {
          setOrgChoices(res.data);
        }
      })
      .catch((e: unknown) => {
        if (!cancelled) {
          setOrgChoices([]);
          setOrgsError(
            getAxiosErrorMessage(e, "No se pudieron cargar las organizaciones"),
          );
        }
      })
      .finally(() => {
        if (!cancelled) {
          setOrgsLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [user?.role, superAdminBlocked]);

  const filtered = useMemo(() => {
    const q = searchInput.trim().toLowerCase();
    if (q === "") {
      return rows;
    }
    return rows.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        s.slug.toLowerCase().includes(q) ||
        s.address.toLowerCase().includes(q),
    );
  }, [rows, searchInput]);

  const searchSuffix =
    user?.role === "SUPER_ADMIN" && tenantMerchantId != null
      ? `?merchantId=${encodeURIComponent(tenantMerchantId)}`
      : "";

  const columns: IDataTableColumn<IStore>[] = [
    {
      id: "name",
      header: "Nombre",
      sortable: true,
      sortValue: (s) => s.name.toLowerCase(),
      cell: (s) => (
        <Link
          to={`/stores/${s.id}${searchSuffix}`}
          className="font-medium text-indigo-300 hover:text-indigo-200"
        >
          {s.name}
        </Link>
      ),
    },
    {
      id: "address",
      header: "Dirección",
      sortable: true,
      sortValue: (s) => s.address.toLowerCase(),
      cell: (s) => s.address,
    },
    {
      id: "phone",
      header: "Teléfono",
      cell: (s) => s.phone,
    },
    {
      id: "status",
      header: "Estado",
      cell: (s) => <StatusBadge kind="store" isActive={s.isActive} />,
    },
    {
      id: "actions",
      header: "Acciones",
      className: "w-[120px]",
      cell: (s) => (
        <Button
          type="button"
          className="rounded bg-slate-800 px-2 py-1 text-xs text-slate-200 hover:bg-slate-700"
          onClick={() => {
            setEditing(s);
            setFormOpen(true);
          }}
        >
          Editar
        </Button>
      ),
    },
  ];

  return (
    <div className="p-6">
      <div className="mb-6 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-2xl font-semibold text-slate-100">Tiendas</h1>
        <RoleGate roles={["SUPER_ADMIN", "MERCHANT_ADMIN"]}>
          <Button
            type="button"
            className="rounded-md bg-indigo-600 px-4 py-2 text-white hover:bg-indigo-500 disabled:opacity-40"
            disabled={superAdminBlocked}
            onClick={() => {
              setEditing(null);
              setFormOpen(true);
            }}
          >
            Nueva tienda
          </Button>
        </RoleGate>
      </div>

      {superAdminBlocked ? (
        <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-amber-200">
          <p className="mb-3">
            Como superadministrador, elige una organización para ver y crear sus
            tiendas (también puedes usar{" "}
            <code className="rounded bg-slate-900 px-1">?merchantId=</code> en la
            URL).
          </p>
          {orgsLoading ? (
            <p className="text-slate-400">Cargando organizaciones…</p>
          ) : orgsError != null ? (
            <div className="space-y-2">
              <p className="text-red-300">{orgsError}</p>
              <Link
                to="/merchants"
                className="inline-block font-medium text-indigo-300 hover:text-indigo-200"
              >
                Ir a Organizaciones
              </Link>
            </div>
          ) : orgChoices.length === 0 ? (
            <div className="space-y-2 text-slate-400">
              <p>
                No se encontraron organizaciones. Puedes crearlas en Organizaciones;
                en un entorno nuevo suele hacer falta ejecutar{" "}
                <code className="rounded bg-slate-900 px-1 text-slate-200">
                  pnpm db:seed
                </code>{" "}
                en la raíz del proyecto.
              </p>
              <Link
                to="/merchants"
                className="inline-block font-medium text-indigo-300 hover:text-indigo-200"
              >
                Ir a Organizaciones
              </Link>
            </div>
          ) : (
            <label className="block max-w-md">
              <span className="mb-1 block text-xs font-medium uppercase tracking-wide text-amber-100/80">
                Organización
              </span>
              <select
                className="mt-1 w-full rounded-md border border-amber-500/20 bg-slate-950 px-3 py-2 text-slate-100 outline-none ring-amber-500/40 focus:ring-2"
                defaultValue=""
                onChange={(e) => {
                  const id = e.target.value;
                  if (id === "") {
                    return;
                  }
                  setSearchParams((prev) => {
                    const next = new URLSearchParams(prev);
                    next.set("merchantId", id);
                    return next;
                  });
                }}
              >
                <option value="">— Selecciona organización —</option>
                {orgChoices.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
              </select>
            </label>
          )}
        </div>
      ) : null}

      <div className="mt-6">
        <DataTable<IStore>
          columns={columns}
          rows={filtered}
          getRowId={(s) => s.id}
          searchPlaceholder="Filtrar por nombre, identificador o dirección…"
          searchValue={searchInput}
          onSearchChange={setSearchInput}
          page={1}
          pageSize={Math.max(filtered.length, 1)}
          totalRows={filtered.length}
          onPageChange={() => {}}
          enablePagination={false}
          sortKey={sortKey}
          sortDir={sortDir}
          onSortChange={(k, d) => {
            setSortKey(k);
            setSortDir(d);
          }}
          isLoading={isLoading}
          emptyMessage="No hay tiendas."
        />
      </div>

      <FormModal
        open={formOpen}
        onOpenChange={(open) => {
          setFormOpen(open);
          if (!open) {
            setEditing(null);
          }
        }}
        title={editing == null ? "Nueva tienda" : "Editar tienda"}
      >
        <StoreForm
          mode={editing == null ? "create" : "edit"}
          store={editing}
          merchantId={
            user?.role === "SUPER_ADMIN" ? tenantMerchantId : undefined
          }
          onCancel={() => {
            setFormOpen(false);
            setEditing(null);
          }}
          onSuccess={() => {
            appToast.success(
              editing == null ? "Tienda creada" : "Tienda actualizada",
            );
            setFormOpen(false);
            setEditing(null);
            void load();
          }}
        />
      </FormModal>
    </div>
  );
}
