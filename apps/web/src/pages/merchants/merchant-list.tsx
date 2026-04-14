import type { IMerchant } from "@gym-platform/types";
import { Button } from "@gym-platform/ui";
import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";

import * as merchantsApi from "@/api/endpoints/merchants";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { DataTable, type IDataTableColumn } from "@/components/data-table";
import { FormModal } from "@/components/form-modal";
import { StatusBadge } from "@/components/status-badge";
import { appToast } from "@/components/toast";
import { useAuth } from "@/hooks/use-auth";
import { getAxiosErrorMessage } from "@/lib/axios-error";
import { formatShortDate } from "@/lib/format-date";
import { MerchantForm } from "@/pages/merchants/merchant-form";

const PAGE_SIZE = 20;

export function MerchantListPage() {
  const { user } = useAuth();
  const isSuperAdmin = user?.role === "SUPER_ADMIN";

  const [rows, setRows] = useState<IMerchant[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [searchInput, setSearchInput] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [sortKey, setSortKey] = useState<string>("name");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");
  const [isLoading, setIsLoading] = useState(true);

  const [formOpen, setFormOpen] = useState(false);
  const [formMode, setFormMode] = useState<"create" | "edit">("create");
  const [editing, setEditing] = useState<IMerchant | null>(null);

  const [confirmStatus, setConfirmStatus] = useState<{
    merchant: IMerchant;
    next: "ACTIVE" | "SUSPENDED";
  } | null>(null);
  const [statusBusy, setStatusBusy] = useState(false);

  const load = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await merchantsApi.listMerchants({
        page,
        limit: PAGE_SIZE,
        search: searchTerm.trim() !== "" ? searchTerm.trim() : undefined,
      });
      setRows(res.data);
      setTotal(res.meta.total);
    } catch (e: unknown) {
      appToast.error(
        getAxiosErrorMessage(e, "No se pudieron cargar las organizaciones"),
      );
      setRows([]);
      setTotal(0);
    } finally {
      setIsLoading(false);
    }
  }, [page, searchTerm]);

  useEffect(() => {
    void load();
  }, [load]);

  const openCreate = () => {
    setFormMode("create");
    setEditing(null);
    setFormOpen(true);
  };

  const openEdit = (m: IMerchant) => {
    setFormMode("edit");
    setEditing(m);
    setFormOpen(true);
  };

  const baseColumns: IDataTableColumn<IMerchant>[] = [
    {
      id: "name",
      header: "Nombre",
      sortable: true,
      sortValue: (m) => m.name.toLowerCase(),
      cell: (m) => (
        <Link
          to={`/merchants/${m.id}`}
          className="font-medium text-indigo-300 hover:text-indigo-200"
        >
          {m.name}
        </Link>
      ),
    },
    {
      id: "slug",
      header: "Identificador",
      sortable: true,
      sortValue: (m) => m.slug,
      cell: (m) => (
        <span className="font-mono text-xs text-slate-400">{m.slug}</span>
      ),
    },
    {
      id: "status",
      header: "Estado",
      cell: (m) => <StatusBadge kind="merchant" status={m.status} />,
    },
    {
      id: "plan",
      header: "Plan",
      sortable: true,
      sortValue: (m) => m.plan,
      cell: (m) => m.plan,
    },
    {
      id: "createdAt",
      header: "Fecha",
      sortable: true,
      sortValue: (m) => new Date(m.createdAt as unknown as string).getTime(),
      cell: (m) => formatShortDate(m.createdAt as unknown as string),
    },
  ];

  const actionsColumn: IDataTableColumn<IMerchant> = {
    id: "actions",
    header: "Acciones",
    className: "w-[200px]",
    cell: (m) => (
      <div className="flex flex-wrap gap-1">
        <Button
          type="button"
          className="rounded bg-slate-800 px-2 py-1 text-xs text-slate-200 hover:bg-slate-700"
          onClick={() => {
            openEdit(m);
          }}
        >
          Editar
        </Button>
        {m.status === "ACTIVE" || m.status === "TRIAL" ? (
          <Button
            type="button"
            className="rounded bg-red-900/40 px-2 py-1 text-xs text-red-200 hover:bg-red-900/60"
            onClick={() => {
              setConfirmStatus({ merchant: m, next: "SUSPENDED" });
            }}
          >
            Suspender
          </Button>
        ) : (
          <Button
            type="button"
            className="rounded bg-emerald-900/40 px-2 py-1 text-xs text-emerald-200 hover:bg-emerald-900/60"
            onClick={() => {
              setConfirmStatus({ merchant: m, next: "ACTIVE" });
            }}
          >
            Activar
          </Button>
        )}
      </div>
    ),
  };

  const columns: IDataTableColumn<IMerchant>[] = isSuperAdmin
    ? [...baseColumns, actionsColumn]
    : baseColumns;

  return (
    <div className="p-6">
      <div className="mb-6 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-2xl font-semibold text-slate-100">
          {isSuperAdmin ? "Organizaciones" : "Mi organización"}
        </h1>
        {isSuperAdmin ? (
          <Button
            type="button"
            className="rounded-md bg-indigo-600 px-4 py-2 text-white hover:bg-indigo-500"
            onClick={openCreate}
          >
            Nueva organización
          </Button>
        ) : null}
      </div>

      <DataTable<IMerchant>
        columns={columns}
        rows={rows}
        getRowId={(m) => m.id}
        searchPlaceholder="Buscar por nombre o identificador…"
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
        sortKey={sortKey}
        sortDir={sortDir}
        onSortChange={(key, dir) => {
          setSortKey(key);
          setSortDir(dir);
        }}
        isLoading={isLoading}
      />

      {isSuperAdmin ? (
        <FormModal
          open={formOpen}
          onOpenChange={setFormOpen}
          title={
            formMode === "create"
              ? "Nueva organización"
              : "Editar organización"
          }
        >
          <MerchantForm
            mode={formMode}
            merchant={editing}
            onCancel={() => {
              setFormOpen(false);
            }}
            onSuccess={() => {
              appToast.success(
                formMode === "create"
                  ? "Organización creada"
                  : "Organización actualizada",
              );
              setFormOpen(false);
              void load();
            }}
          />
        </FormModal>
      ) : null}

      <ConfirmDialog
        open={confirmStatus != null}
        onOpenChange={(open) => {
          if (!open) {
            setConfirmStatus(null);
          }
        }}
        title={
          confirmStatus?.next === "SUSPENDED"
            ? "¿Suspender organización?"
            : "¿Activar organización?"
        }
        description={
          confirmStatus != null ? (
            <span>
              Se actualizará el estado de{" "}
              <strong className="text-slate-200">
                {confirmStatus.merchant.name}
              </strong>
              .
            </span>
          ) : null
        }
        confirmLabel={confirmStatus?.next === "SUSPENDED" ? "Suspender" : "Activar"}
        tone={confirmStatus?.next === "SUSPENDED" ? "danger" : "primary"}
        isConfirming={statusBusy}
        onConfirm={async () => {
          if (confirmStatus == null) {
            return;
          }
          setStatusBusy(true);
          try {
            await merchantsApi.updateMerchantStatus(confirmStatus.merchant.id, {
              status: confirmStatus.next,
            });
            appToast.success("Estado actualizado");
            setConfirmStatus(null);
            void load();
          } catch (e: unknown) {
            appToast.error(getAxiosErrorMessage(e, "No se pudo actualizar el estado"));
          } finally {
            setStatusBusy(false);
          }
        }}
      />
    </div>
  );
}
