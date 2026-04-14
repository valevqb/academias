import type { IMerchant, IStore } from "@gym-platform/types";
import { Button } from "@gym-platform/ui";
import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";

import * as merchantsApi from "@/api/endpoints/merchants";
import * as storesApi from "@/api/endpoints/stores";
import { DataTable, type IDataTableColumn } from "@/components/data-table";
import { StatusBadge } from "@/components/status-badge";
import { appToast } from "@/components/toast";
import { useAuth } from "@/hooks/use-auth";
import { getAxiosErrorMessage } from "@/lib/axios-error";

export function MerchantDetailPage() {
  const { merchantId } = useParams<{ merchantId: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [merchant, setMerchant] = useState<IMerchant | null>(null);
  const [stores, setStores] = useState<IStore[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const load = useCallback(async () => {
    if (merchantId == null || merchantId === "") {
      return;
    }
    setIsLoading(true);
    try {
      const m = await merchantsApi.getMerchant(merchantId);
      setMerchant(m);
      const list =
        user?.role === "SUPER_ADMIN"
          ? await storesApi.listStores({ merchantId })
          : await storesApi.listStores();
      setStores(list);
    } catch (e: unknown) {
      appToast.error(
        getAxiosErrorMessage(e, "No se pudo cargar la organización"),
      );
      setMerchant(null);
      setStores([]);
    } finally {
      setIsLoading(false);
    }
  }, [merchantId, user?.role]);

  useEffect(() => {
    void load();
  }, [load]);

  const storeQuery =
    user?.role === "SUPER_ADMIN" && merchantId != null
      ? `?merchantId=${encodeURIComponent(merchantId)}`
      : "";

  const columns: IDataTableColumn<IStore>[] = [
    {
      id: "name",
      header: "Nombre",
      cell: (s) => (
        <Link
          to={`/stores/${s.id}${storeQuery}`}
          className="font-medium text-indigo-300 hover:text-indigo-200"
        >
          {s.name}
        </Link>
      ),
    },
    {
      id: "slug",
      header: "Identificador",
      cell: (s) => (
        <span className="font-mono text-xs text-slate-400">{s.slug}</span>
      ),
    },
    {
      id: "address",
      header: "Dirección",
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
  ];

  if (merchantId == null || merchantId === "") {
    return (
      <div className="p-6 text-slate-400">Organización no especificada.</div>
    );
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
          to="/merchants"
          className="text-sm text-indigo-400 hover:text-indigo-300"
        >
          {user?.role === "SUPER_ADMIN"
            ? "Lista de organizaciones"
            : "Volver a mi organización"}
        </Link>
      </div>

      {isLoading || merchant == null ? (
        <p className="text-slate-500">Cargando…</p>
      ) : (
        <>
          <div className="mb-8 rounded-lg border border-slate-800 bg-slate-900/40 p-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <h1 className="text-2xl font-semibold text-slate-100">
                  {merchant.name}
                </h1>
                <p className="mt-1 font-mono text-sm text-slate-500">
                  {merchant.slug}
                </p>
              </div>
              <StatusBadge kind="merchant" status={merchant.status} />
            </div>
            <dl className="mt-6 grid gap-4 sm:grid-cols-2">
              <div>
                <dt className="text-xs font-medium uppercase text-slate-500">
                  Plan
                </dt>
                <dd className="mt-1 text-slate-200">{merchant.plan}</dd>
              </div>
              <div>
                <dt className="text-xs font-medium uppercase text-slate-500">
                  Configuración
                </dt>
                <dd className="mt-1 font-mono text-xs text-slate-400">
                  {JSON.stringify(merchant.settings)}
                </dd>
              </div>
            </dl>
          </div>

          <h2 className="mb-4 text-lg font-semibold text-slate-100">
            Tiendas asociadas
          </h2>
          <DataTable<IStore>
            columns={columns}
            rows={stores}
            getRowId={(s) => s.id}
            searchValue=""
            onSearchChange={() => {}}
            showSearch={false}
            enablePagination={false}
            page={1}
            pageSize={Math.max(stores.length, 1)}
            totalRows={stores.length}
            onPageChange={() => {}}
            isLoading={false}
            emptyMessage="Esta organización aún no tiene tiendas."
          />
        </>
      )}
    </div>
  );
}
