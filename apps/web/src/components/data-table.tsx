import { Button } from "@gym-platform/ui";
import type { ReactNode } from "react";

export interface IDataTableColumn<T> {
  id: string;
  header: string;
  sortable?: boolean;
  className?: string;
  cell: (row: T) => ReactNode;
  /** Valor usado al ordenar en cliente (opcional). */
  sortValue?: (row: T) => string | number;
}

export interface IDataTableProps<T> {
  columns: IDataTableColumn<T>[];
  rows: T[];
  getRowId: (row: T) => string;
  searchPlaceholder?: string;
  searchValue: string;
  onSearchChange: (value: string) => void;
  onSearchSubmit?: () => void;
  /** Por defecto muestra buscador y paginación. */
  showSearch?: boolean;
  enablePagination?: boolean;
  page: number;
  pageSize: number;
  totalRows: number;
  onPageChange: (page: number) => void;
  sortKey?: string;
  sortDir?: "asc" | "desc";
  onSortChange?: (columnId: string, direction: "asc" | "desc") => void;
  isLoading?: boolean;
  emptyMessage?: string;
  toolbar?: ReactNode;
}

function sortedRows<T>(
  rows: T[],
  columns: IDataTableColumn<T>[],
  sortKey: string | undefined,
  sortDir: "asc" | "desc" | undefined,
): T[] {
  if (sortKey == null || sortDir == null) {
    return rows;
  }
  const col = columns.find((c) => c.id === sortKey);
  if (col?.sortValue == null) {
    return rows;
  }
  const dir = sortDir === "asc" ? 1 : -1;
  return [...rows].sort((a, b) => {
    const va = col.sortValue!(a);
    const vb = col.sortValue!(b);
    if (va < vb) {
      return -1 * dir;
    }
    if (va > vb) {
      return 1 * dir;
    }
    return 0;
  });
}

export function DataTable<T>({
  columns,
  rows,
  getRowId,
  searchPlaceholder = "Buscar…",
  searchValue,
  onSearchChange,
  onSearchSubmit,
  showSearch = true,
  enablePagination = true,
  page,
  pageSize,
  totalRows,
  onPageChange,
  sortKey,
  sortDir,
  onSortChange,
  isLoading = false,
  emptyMessage = "Sin resultados.",
  toolbar,
}: IDataTableProps<T>) {
  const displayRows = sortedRows(rows, columns, sortKey, sortDir);
  const totalPages = Math.max(1, Math.ceil(totalRows / pageSize));
  const showHeaderRow = showSearch || toolbar != null;

  const toggleSort = (columnId: string, sortable?: boolean) => {
    if (sortable !== true || onSortChange == null) {
      return;
    }
    if (sortKey === columnId) {
      onSortChange(columnId, sortDir === "asc" ? "desc" : "asc");
    } else {
      onSortChange(columnId, "asc");
    }
  };

  return (
    <div className="rounded-lg border border-slate-800 bg-slate-900/40">
      {showHeaderRow ? (
        <div className="flex flex-col gap-3 border-b border-slate-800 p-4 sm:flex-row sm:items-center sm:justify-between">
          {showSearch ? (
            <form
              className="flex max-w-md flex-1 gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                onSearchSubmit?.();
              }}
            >
              <input
                type="search"
                value={searchValue}
                onChange={(e) => {
                  onSearchChange(e.target.value);
                }}
                placeholder={searchPlaceholder}
                className="w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 outline-none ring-indigo-500 focus:ring-2"
              />
              {onSearchSubmit != null && (
                <Button
                  type="submit"
                  className="shrink-0 rounded-md bg-slate-800 px-3 py-2 text-sm text-slate-100 hover:bg-slate-700"
                >
                  Buscar
                </Button>
              )}
            </form>
          ) : (
            <div className="flex-1" />
          )}
          {toolbar != null && (
            <div className="flex flex-wrap gap-2">{toolbar}</div>
          )}
        </div>
      ) : null}
      <div className="overflow-x-auto">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead className="border-b border-slate-800 bg-slate-950/80 text-xs font-semibold uppercase tracking-wide text-slate-500">
            <tr>
              {columns.map((col) => (
                <th
                  key={col.id}
                  scope="col"
                  className={`px-4 py-3 ${col.className ?? ""}`}
                >
                  {col.sortable === true && onSortChange != null ? (
                    <button
                      type="button"
                      className="inline-flex items-center gap-1 text-slate-400 hover:text-slate-200"
                      onClick={() => {
                        toggleSort(col.id, col.sortable);
                      }}
                    >
                      {col.header}
                      {sortKey === col.id && (
                        <span aria-hidden>{sortDir === "asc" ? "↑" : "↓"}</span>
                      )}
                    </button>
                  ) : (
                    col.header
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800">
            {isLoading ? (
              <tr>
                <td
                  colSpan={columns.length}
                  className="px-4 py-12 text-center text-slate-500"
                >
                  Cargando…
                </td>
              </tr>
            ) : displayRows.length === 0 ? (
              <tr>
                <td
                  colSpan={columns.length}
                  className="px-4 py-12 text-center text-slate-500"
                >
                  {emptyMessage}
                </td>
              </tr>
            ) : (
              displayRows.map((row) => (
                <tr
                  key={getRowId(row)}
                  className="hover:bg-slate-900/60"
                >
                  {columns.map((col) => (
                    <td
                      key={col.id}
                      className={`px-4 py-3 text-slate-200 ${col.className ?? ""}`}
                    >
                      {col.cell(row)}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      {enablePagination ? (
        <div className="flex flex-col items-center justify-between gap-2 border-t border-slate-800 px-4 py-3 text-sm text-slate-500 sm:flex-row">
          <span>
            Total: <strong className="text-slate-300">{totalRows}</strong>
          </span>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              className="rounded-md border border-slate-700 bg-transparent px-3 py-1.5 text-slate-300 hover:bg-slate-800 disabled:opacity-40"
              disabled={page <= 1 || isLoading}
              onClick={() => {
                onPageChange(page - 1);
              }}
            >
              Anterior
            </Button>
            <span className="text-slate-400">
              Página {page} / {totalPages}
            </span>
            <Button
              type="button"
              className="rounded-md border border-slate-700 bg-transparent px-3 py-1.5 text-slate-300 hover:bg-slate-800 disabled:opacity-40"
              disabled={page >= totalPages || isLoading}
              onClick={() => {
                onPageChange(page + 1);
              }}
            >
              Siguiente
            </Button>
          </div>
        </div>
      ) : (
        <div className="border-t border-slate-800 px-4 py-2 text-sm text-slate-500">
          Total: <strong className="text-slate-300">{totalRows}</strong>
        </div>
      )}
    </div>
  );
}
