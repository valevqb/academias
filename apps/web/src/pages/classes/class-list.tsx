import type { IClassListItem, IMerchant } from "@gym-platform/types";
import { Button } from "@gym-platform/ui";
import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";

import * as classesApi from "@/api/endpoints/classes";
import * as merchantsApi from "@/api/endpoints/merchants";
import { DataTable, type IDataTableColumn } from "@/components/data-table";
import { FormModal } from "@/components/form-modal";
import { RoleGate } from "@/components/role-gate";
import { StatusBadge } from "@/components/status-badge";
import { appToast } from "@/components/toast";
import { useAuth } from "@/hooks/use-auth";
import { useTenantMerchantId } from "@/hooks/use-tenant-merchant-id";
import { getAxiosErrorMessage } from "@/lib/axios-error";
import { ClassForm } from "@/pages/classes/class-form";

export interface IClassListPageProps {
  instructorIdFilter?: string;
  pageTitle?: string;
}

export function ClassListPage({
  instructorIdFilter,
  pageTitle = "Clases",
}: IClassListPageProps) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [, setSearchParams] = useSearchParams();
  const tenantMerchantId = useTenantMerchantId();

  const [rows, setRows] = useState<IClassListItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchInput, setSearchInput] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [orgChoices, setOrgChoices] = useState<IMerchant[]>([]);
  const [orgsLoading, setOrgsLoading] = useState(false);
  const [orgsError, setOrgsError] = useState<string | null>(null);

  const superBlocked =
    user?.role === "SUPER_ADMIN" &&
    (tenantMerchantId == null || tenantMerchantId === "");

  const merchantQ =
    user?.role === "SUPER_ADMIN" && tenantMerchantId != null
      ? { merchantId: tenantMerchantId }
      : undefined;

  const load = useCallback(async () => {
    if (superBlocked) {
      setRows([]);
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    try {
      const list = await classesApi.listClasses({
        merchantId: merchantQ?.merchantId,
        instructorId: instructorIdFilter,
      });
      setRows(list);
    } catch (e: unknown) {
      appToast.error(getAxiosErrorMessage(e, "No se pudieron cargar las clases"));
      setRows([]);
    } finally {
      setIsLoading(false);
    }
  }, [superBlocked, merchantQ?.merchantId, instructorIdFilter]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (user?.role !== "SUPER_ADMIN" || !superBlocked) {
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
  }, [user?.role, superBlocked]);

  const filtered = searchInput.trim()
    ? rows.filter(
        (c) =>
          c.name.toLowerCase().includes(searchInput.trim().toLowerCase()) ||
          c.storeName.toLowerCase().includes(searchInput.trim().toLowerCase()),
      )
    : rows;

  const detailSearch =
    user?.role === "SUPER_ADMIN" && tenantMerchantId != null
      ? `?merchantId=${encodeURIComponent(tenantMerchantId)}`
      : "";

  const columns: IDataTableColumn<IClassListItem>[] = [
    {
      id: "name",
      header: "Nombre",
      cell: (c) => (
        <Link
          to={`/classes/${c.id}${detailSearch}`}
          className="font-medium text-indigo-300 hover:text-indigo-200"
        >
          {c.name}
        </Link>
      ),
    },
    { id: "store", header: "Tienda", cell: (c) => c.storeName },
    { id: "instructor", header: "Instructor/a", cell: (c) => c.instructorName },
    { id: "capacity", header: "Cupo", cell: (c) => String(c.capacity) },
    {
      id: "schedules",
      header: "Horarios",
      cell: (c) => String(c.schedulesCount ?? "—"),
    },
    {
      id: "status",
      header: "Estado",
      cell: (c) => <StatusBadge kind="store" isActive={c.isActive} />,
    },
    {
      id: "actions",
      header: "Acciones",
      className: "w-[120px]",
      cell: (c) => (
        <RoleGate roles={["SUPER_ADMIN", "MERCHANT_ADMIN", "CO_ADMIN"]}>
          <Button
            type="button"
            className="rounded bg-slate-800 px-2 py-1 text-xs text-slate-200 hover:bg-slate-700"
            onClick={() => {
              navigate(`/classes/${c.id}${detailSearch}`);
            }}
          >
            Gestionar
          </Button>
        </RoleGate>
      ),
    },
  ];

  return (
    <div className="p-6">
      <div className="mb-6 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-2xl font-semibold text-slate-100">{pageTitle}</h1>
        <RoleGate roles={["SUPER_ADMIN", "MERCHANT_ADMIN", "CO_ADMIN"]}>
          <Button
            type="button"
            className="rounded-md bg-indigo-600 px-4 py-2 text-white hover:bg-indigo-500 disabled:opacity-40"
            disabled={superBlocked}
            onClick={() => {
              setFormOpen(true);
            }}
          >
            Nueva clase
          </Button>
        </RoleGate>
      </div>

      {superBlocked ? (
        <div className="mb-4 rounded-lg border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-amber-200">
          <p className="mb-3">
            Como superadministrador, elige una organización para ver y gestionar
            sus clases (también puedes usar{" "}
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

      <DataTable<IClassListItem>
        columns={columns}
        rows={filtered}
        getRowId={(c) => c.id}
        searchPlaceholder="Filtrar por nombre o tienda…"
        searchValue={searchInput}
        onSearchChange={setSearchInput}
        enablePagination={false}
        page={1}
        pageSize={Math.max(filtered.length, 1)}
        totalRows={filtered.length}
        onPageChange={() => {}}
        isLoading={isLoading}
      />

      <FormModal
        open={formOpen}
        onOpenChange={setFormOpen}
        title="Nueva clase"
      >
        <ClassForm
          merchantQuery={merchantQ}
          onCancel={() => {
            setFormOpen(false);
          }}
          onSuccess={() => {
            appToast.success("Clase creada");
            setFormOpen(false);
            void load();
          }}
        />
      </FormModal>
    </div>
  );
}
