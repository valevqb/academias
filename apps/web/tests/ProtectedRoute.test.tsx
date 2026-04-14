import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";

import { ProtectedRoute } from "@/components/protected-route";
import { AuthContext, type IAuthContextValue } from "@/contexts/auth-context";

const baseUser = {
  id: "u1",
  email: "admin@test.dev",
  name: "Admin",
  merchantId: "m1",
  storeIds: [] as string[],
  avatarUrl: "",
  isActive: true,
};

function renderWithAuth(
  initialPath: string,
  value: IAuthContextValue,
): void {
  render(
    <AuthContext.Provider value={value}>
      <MemoryRouter initialEntries={[initialPath]}>
        <Routes>
          <Route path="/login" element={<h1>Login page</h1>} />
          <Route path="/unauthorized" element={<h1>Unauthorized page</h1>} />
          <Route element={<ProtectedRoute />}>
            <Route path="/stores" element={<h1>Stores area</h1>} />
          </Route>
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>,
  );
}

describe("ProtectedRoute", () => {
  it("should redirect to login when not authenticated", async () => {
    const value: IAuthContextValue = {
      user: null,
      isAuthenticated: false,
      login: vi.fn(),
      logout: vi.fn(),
      isAuthBusy: false,
    };
    renderWithAuth("/stores", value);
    expect(await screen.findByRole("heading", { name: /login page/i })).toBeInTheDocument();
  });

  it("should render protected content when authenticated with allowed role", async () => {
    const value: IAuthContextValue = {
      user: { ...baseUser, role: "MERCHANT_ADMIN" },
      isAuthenticated: true,
      login: vi.fn(),
      logout: vi.fn(),
      isAuthBusy: false,
    };
    renderWithAuth("/stores", value);
    expect(
      await screen.findByRole("heading", { name: /stores area/i }),
    ).toBeInTheDocument();
  });

  it("should redirect to unauthorized when role cannot access path", async () => {
    const value: IAuthContextValue = {
      user: { ...baseUser, role: "CLIENT" },
      isAuthenticated: true,
      login: vi.fn(),
      logout: vi.fn(),
      isAuthBusy: false,
    };
    renderWithAuth("/stores", value);
    expect(
      await screen.findByRole("heading", { name: /unauthorized page/i }),
    ).toBeInTheDocument();
  });
});
