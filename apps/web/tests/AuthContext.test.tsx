import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import * as authApi from "@/api/endpoints/auth";
import { AuthProvider } from "@/contexts/auth-context";
import { useAuth } from "@/hooks/use-auth";
import {
  AUTH_STORAGE_CHANGE_EVENT,
  getStoredUser,
  setSession,
} from "@/lib/auth-storage";

vi.mock("@/api/endpoints/auth", () => ({
  login: vi.fn(),
  logout: vi.fn(),
  refreshTokens: vi.fn(),
}));

vi.mock("@/lib/auth-storage", async () => {
  const actual = await vi.importActual<typeof import("@/lib/auth-storage")>(
    "@/lib/auth-storage",
  );
  return {
    ...actual,
    getStoredUser: vi.fn(),
    setSession: vi.fn(),
    clearSession: vi.fn(),
    getRefreshToken: vi.fn(),
  };
});

function AuthProbe() {
  const { user, login, logout, isAuthBusy } = useAuth();
  return (
    <div>
      <span data-testid="user-email">{user?.email ?? "none"}</span>
      <span data-testid="busy">{isAuthBusy ? "busy" : "idle"}</span>
      <button
        type="button"
        onClick={() => {
          void login({ email: "a@test.dev", password: "secret" });
        }}
      >
        Sign in
      </button>
      <button type="button" onClick={() => void logout()}>
        Sign out
      </button>
    </div>
  );
}

describe("AuthProvider", () => {
  it("should update user after login succeeds", async () => {
    const user = userEvent.setup();
    vi.mocked(getStoredUser).mockReturnValue(null);
    const tokens = {
      accessToken: "at",
      refreshToken: "rt",
      user: {
        id: "u1",
        email: "a@test.dev",
        name: "A",
        role: "CLIENT" as const,
        merchantId: "m1",
        storeIds: [] as string[],
        avatarUrl: "",
        isActive: true,
      },
    };
    vi.mocked(authApi.login).mockResolvedValue(tokens);

    render(
      <AuthProvider>
        <AuthProbe />
      </AuthProvider>,
    );

    expect(screen.getByTestId("user-email")).toHaveTextContent("none");

    await user.click(screen.getByRole("button", { name: /sign in/i }));

    await waitFor(() => {
      expect(screen.getByTestId("user-email")).toHaveTextContent("a@test.dev");
    });
    expect(authApi.login).toHaveBeenCalledWith({
      email: "a@test.dev",
      password: "secret",
    });
    expect(setSession).toHaveBeenCalledWith(tokens);
  });

  it("should clear user after logout", async () => {
    const user = userEvent.setup();
    const stored = {
      id: "u1",
      email: "b@test.dev",
      name: "B",
      role: "CLIENT" as const,
      merchantId: "m1",
      storeIds: [] as string[],
      avatarUrl: "",
      isActive: true,
    };
    vi.mocked(getStoredUser).mockReturnValue(stored);

    const { unmount } = render(
      <AuthProvider>
        <AuthProbe />
      </AuthProvider>,
    );

    expect(screen.getByTestId("user-email")).toHaveTextContent("b@test.dev");

    const { getRefreshToken, clearSession } = await import("@/lib/auth-storage");
    vi.mocked(getRefreshToken).mockReturnValue("rt");
    vi.mocked(authApi.logout).mockResolvedValue(undefined);

    await user.click(screen.getByRole("button", { name: /sign out/i }));

    await waitFor(() => {
      expect(screen.getByTestId("user-email")).toHaveTextContent("none");
    });
    expect(authApi.logout).toHaveBeenCalledWith("rt");
    expect(clearSession).toHaveBeenCalled();
    unmount();
  });

  it("should sync user when auth storage change event fires (refresh / other tab)", async () => {
    vi.mocked(getStoredUser).mockReturnValue(null);

    render(
      <AuthProvider>
        <AuthProbe />
      </AuthProvider>,
    );

    expect(screen.getByTestId("user-email")).toHaveTextContent("none");

    const updated = {
      id: "u2",
      email: "synced@test.dev",
      name: "Synced",
      role: "MERCHANT_ADMIN" as const,
      merchantId: "m1",
      storeIds: [] as string[],
      avatarUrl: "",
      isActive: true,
    };
    vi.mocked(getStoredUser).mockReturnValue(updated);
    await act(async () => {
      window.dispatchEvent(new Event(AUTH_STORAGE_CHANGE_EVENT));
    });

    await waitFor(() => {
      expect(screen.getByTestId("user-email")).toHaveTextContent(
        "synced@test.dev",
      );
    });
  });
});
