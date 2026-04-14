import type { IPublicStoreLandingPayload } from "@gym-platform/types";
import { useCallback, useEffect, useState } from "react";

import { publicApiClient } from "@/api/public-client";

interface IApiEnvelope {
  data: IPublicStoreLandingPayload;
}

interface IUseStoreDataState {
  payload: IPublicStoreLandingPayload | null;
  isLoading: boolean;
  isNotFound: boolean;
  errorMessage: string | null;
}

const cache = new Map<string, IPublicStoreLandingPayload>();

function cacheKey(merchantSlug: string, storeSlug: string): string {
  return `${merchantSlug}/${storeSlug}`;
}

export function useStoreData(
  merchantSlug: string | undefined,
  storeSlug: string | undefined
): IUseStoreDataState & { refetch: () => Promise<void> } {
  const [state, setState] = useState<IUseStoreDataState>({
    payload: null,
    isLoading: true,
    isNotFound: false,
    errorMessage: null,
  });

  const fetchData = useCallback(async (): Promise<void> => {
    if (merchantSlug == null || storeSlug == null || merchantSlug === "" || storeSlug === "") {
      setState({
        payload: null,
        isLoading: false,
        isNotFound: true,
        errorMessage: null,
      });
      return;
    }

    const key = cacheKey(merchantSlug, storeSlug);
    const cached = cache.get(key);
    if (cached != null) {
      setState({
        payload: cached,
        isLoading: false,
        isNotFound: false,
        errorMessage: null,
      });
      return;
    }

    setState((s) => ({
      ...s,
      isLoading: true,
      errorMessage: null,
      isNotFound: false,
    }));

    try {
      const { data: envelope } = await publicApiClient.get<IApiEnvelope>(
        `/public/stores/${encodeURIComponent(merchantSlug)}/${encodeURIComponent(storeSlug)}`
      );
      cache.set(key, envelope.data);
      setState({
        payload: envelope.data,
        isLoading: false,
        isNotFound: false,
        errorMessage: null,
      });
    } catch (err: unknown) {
      const status =
        err != null && typeof err === "object" && "response" in err
          ? (err as { response?: { status?: number } }).response?.status
          : undefined;
      if (status === 404) {
        setState({
          payload: null,
          isLoading: false,
          isNotFound: true,
          errorMessage: null,
        });
        return;
      }
      const message =
        err != null && typeof err === "object" && "message" in err
          ? String((err as { message: unknown }).message)
          : "No se pudo cargar la tienda.";
      setState({
        payload: null,
        isLoading: false,
        isNotFound: false,
        errorMessage: message,
      });
    }
  }, [merchantSlug, storeSlug]);

  useEffect(() => {
    void fetchData();
  }, [fetchData]);

  return { ...state, refetch: fetchData };
}
