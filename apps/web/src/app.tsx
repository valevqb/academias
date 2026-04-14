import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";

import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { ProtectedRoute } from "@/components/protected-route";
import { AuthProvider } from "@/contexts/auth-context";
import { BookingDetailPage } from "@/pages/bookings/booking-detail";
import { BookingListPage } from "@/pages/bookings/booking-list";
import { ClassDetailPage } from "@/pages/classes/class-detail";
import { ClassListPage } from "@/pages/classes/class-list";
import { MyClassesPage } from "@/pages/classes/my-classes-page";
import { DashboardPage } from "@/pages/dashboard";
import { LoginPage } from "@/pages/login";
import { MerchantDetailPage } from "@/pages/merchants/merchant-detail";
import { MerchantListPage } from "@/pages/merchants/merchant-list";
import { NotFoundPage } from "@/pages/not-found";
import { WeeklySchedulePage } from "@/pages/schedule/weekly-schedule-page";
import { SectionPage } from "@/pages/section-page";
import { StoreDetailPage } from "@/pages/stores/store-detail";
import { StoreListPage } from "@/pages/stores/store-list";
import { UnauthorizedPage } from "@/pages/unauthorized";
import { UserDetailPage } from "@/pages/users/user-detail";
import { UserListPage } from "@/pages/users/user-list";

export function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route element={<ProtectedRoute />}>
            <Route path="/unauthorized" element={<UnauthorizedPage />} />
            <Route element={<DashboardLayout />}>
              <Route path="/" element={<DashboardPage />} />
              <Route path="/merchants" element={<MerchantListPage />} />
              <Route
                path="/merchants/:merchantId"
                element={<MerchantDetailPage />}
              />
              <Route path="/stores" element={<StoreListPage />} />
              <Route path="/stores/:storeId" element={<StoreDetailPage />} />
              <Route
                path="/my-merchant"
                element={<Navigate to="/merchants" replace />}
              />
              <Route path="/users" element={<UserListPage />} />
              <Route path="/users/:userId" element={<UserDetailPage />} />
              <Route path="/classes" element={<ClassListPage />} />
              <Route path="/classes/:classId" element={<ClassDetailPage />} />
              <Route path="/bookings" element={<BookingListPage />} />
              <Route
                path="/bookings/:bookingId"
                element={<BookingDetailPage />}
              />
              <Route
                path="/settings"
                element={<SectionPage title="Ajustes" />}
              />
              <Route path="/my-classes" element={<MyClassesPage />} />
              <Route path="/schedule" element={<WeeklySchedulePage />} />
              <Route
                path="/my-bookings"
                element={<SectionPage title="Mis Reservas" />}
              />
              <Route
                path="/profile"
                element={<SectionPage title="Mi Perfil" />}
              />
            </Route>
          </Route>
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
