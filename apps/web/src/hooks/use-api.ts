import { useCallback, useEffect, useState } from "react";

export interface IUseApiState<T> {
  data: T | null;
  error: Error | null;
  isLoading: boolean;
}

export interface IUseApiResult<T> extends IUseApiState<T> {
  refetch: () => Promise<void>;
}

/**
 * Hook genérico para llamadas API con estados de carga y error.
 * Por defecto ejecuta al montar cuando `enabled` es true.
 */
export function useApi<T>(
  fetcher: () => Promise<T>,
  options?: { enabled?: boolean },
): IUseApiResult<T> {
  const enabled = options?.enabled ?? true;
  const [state, setState] = useState<IUseApiState<T>>({
    data: null,
    error: null,
    isLoading: enabled,
  });

  const run = useCallback(async () => {
    setState((s) => ({ ...s, isLoading: true, error: null }));
    try {
      const data = await fetcher();
      setState({ data, error: null, isLoading: false });
    } catch (e: unknown) {
      const error =
        e instanceof Error ? e : new Error("Error desconocido al cargar datos");
      setState({ data: null, error, isLoading: false });
    }
  }, [fetcher]);

  useEffect(() => {
    if (!enabled) {
      setState({ data: null, error: null, isLoading: false });
      return;
    }
    let cancelled = false;
    void (async () => {
      setState({ data: null, error: null, isLoading: true });
      try {
        const data = await fetcher();
        if (!cancelled) {
          setState({ data, error: null, isLoading: false });
        }
      } catch (e: unknown) {
        if (!cancelled) {
          const error =
            e instanceof Error
              ? e
              : new Error("Error desconocido al cargar datos");
          setState({ data: null, error, isLoading: false });
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [enabled, fetcher]);

  return { ...state, refetch: run };
}
