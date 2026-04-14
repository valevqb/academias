import type { IAuthUserResponse, ILoginRequestDto } from "@gym-platform/types";
import {
  createContext,
  type ReactNode,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";

import * as authApi from "@/api/endpoints/auth";
import {
  AUTH_STORAGE_CHANGE_EVENT,
  clearSession,
  getAccessToken,
  getRefreshToken,
  getStoredUser,
  setSession,
  setStoredUser,
} from "@/lib/auth-storage";

export interface IAuthContextValue {
  user: IAuthUserResponse | null;
  isAuthenticated: boolean;
  login: (credentials: ILoginRequestDto) => Promise<void>;
  logout: () => Promise<void>;
  isAuthBusy: boolean;
}

export const AuthContext = createContext<IAuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<IAuthUserResponse | null>(() =>
    getStoredUser(),
  );
  const [isAuthBusy, setIsAuthBusy] = useState(false);

  const syncFromStorage = useCallback(() => {
    setUser(getStoredUser());
  }, []);

  useEffect(() => {
    window.addEventListener(AUTH_STORAGE_CHANGE_EVENT, syncFromStorage);
    return () => {
      window.removeEventListener(AUTH_STORAGE_CHANGE_EVENT, syncFromStorage);
    };
  }, [syncFromStorage]);

  /** Alinea rol y datos con la BD (JwtStrategy ya usa BD; la UI podía estar desactualizada). */
  useEffect(() => {
    const token = getAccessToken();
    if (token == null || token === "") {
      return;
    }
    let cancelled = false;
    void (async () => {
      try {
        const profile = await authApi.getCurrentUser();
        if (!cancelled) {
          setStoredUser(profile);
        }
      } catch {
        // 401: el interceptor intentará refresh en la siguiente petición con datos
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const login = useCallback(async (credentials: ILoginRequestDto) => {
    setIsAuthBusy(true);
    try {
      const tokens = await authApi.login(credentials);
      setSession(tokens);
      setUser(tokens.user);
    } finally {
      setIsAuthBusy(false);
    }
  }, []);

  const logout = useCallback(async () => {
    setIsAuthBusy(true);
    try {
      const refreshToken = getRefreshToken();
      if (refreshToken != null && refreshToken !== "") {
        try {
          await authApi.logout(refreshToken);
        } catch {
          // Idempotente: limpiamos sesión aunque el servidor falle
        }
      }
      clearSession();
      setUser(null);
    } finally {
      setIsAuthBusy(false);
    }
  }, []);

  const value = useMemo<IAuthContextValue>(
    () => ({
      user,
      isAuthenticated: user != null,
      login,
      logout,
      isAuthBusy,
    }),
    [user, login, logout, isAuthBusy],
  );

  return (
    <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
  );
}
