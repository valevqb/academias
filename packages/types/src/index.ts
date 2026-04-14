/** Tipos de dominio compartidos (solo TypeScript, sin valores en runtime). */

type EntityFields = {
  id: string;
  createdAt: Date;
  updatedAt: Date;
};

export type UserRole =
  | "SUPER_ADMIN"
  | "MERCHANT_ADMIN"
  | "CO_ADMIN"
  | "INSTRUCTOR"
  | "CLIENT";

/** Usuario devuelto por login / refresh (sin secretos). */
export interface IAuthUserResponse {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  merchantId: string | null;
  storeIds: string[];
  avatarUrl: string;
  isActive: boolean;
}

export interface IAuthTokensResponse {
  accessToken: string;
  refreshToken: string;
  user: IAuthUserResponse;
}

export interface ILoginRequestDto {
  email: string;
  password: string;
}

export interface IRefreshTokenRequestDto {
  refreshToken: string;
}

export type MerchantStatus = "ACTIVE" | "SUSPENDED" | "TRIAL";

export type StoreStatus = "ACTIVE" | "INACTIVE";

export type ClassStatus =
  | "SCHEDULED"
  | "IN_PROGRESS"
  | "COMPLETED"
  | "CANCELLED";

export type BookingStatus =
  | "CONFIRMED"
  | "CANCELLED"
  | "NO_SHOW"
  | "COMPLETED";

export type IMerchant = EntityFields & {
  name: string;
  slug: string;
  status: MerchantStatus;
  plan: string;
  settings: Record<string, unknown>;
};

/** Cuerpo de POST /merchants (slug lo asigna el servidor; estado opcional, por defecto prueba). */
export type CreateMerchantRequestDto = {
  name: string;
  plan: string;
  status?: MerchantStatus;
  settings?: Record<string, unknown>;
};

export type UpdateMerchantRequestDto = Partial<
  Pick<IMerchant, "name" | "plan" | "settings">
>;

export type UpdateMerchantStatusRequestDto = {
  status: Exclude<MerchantStatus, "TRIAL">;
};

export interface IStoreLandingSocialLinks {
  instagram?: string;
  facebook?: string;
  whatsapp?: string;
}

/** Configuración de landing pública (JSON `landingConfig` en BD). */
export interface IStoreLandingConfig {
  heroImageUrl?: string;
  tagline?: string;
  description?: string;
  primaryColor?: string;
  secondaryColor?: string;
  logo?: string;
  socialLinks?: IStoreLandingSocialLinks;
  contactPhone?: string;
  contactEmail?: string;
  showSchedule?: boolean;
  showInstructors?: boolean;
}

export type IStore = EntityFields & {
  merchantId: string;
  name: string;
  slug: string;
  address: string;
  phone: string;
  email: string;
  timezone: string;
  landingConfig: IStoreLandingConfig;
  isActive: boolean;
};

/** Cuerpo de POST /stores (sin `merchantId` ni `slug`; el slug es único por merchant). */
export type CreateStoreRequestDto = {
  name: string;
  address: string;
  phone: string;
  email: string;
  timezone: string;
  landingConfig?: IStoreLandingConfig;
};

export type UpdateStoreRequestDto = Partial<CreateStoreRequestDto>;

export interface IPublicStoreClassScheduleView {
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  validFrom: string;
  validUntil: string | null;
}

export interface IPublicStoreClassView {
  name: string;
  description: string;
  capacity: number;
  durationMinutes: number;
  instructorName?: string;
  schedules: IPublicStoreClassScheduleView[];
}

/** Respuesta pública de landing (sin IDs internos ni datos sensibles de admin). */
export interface IPublicStoreLandingPayload {
  merchant: {
    name: string;
    slug: string;
  };
  store: {
    name: string;
    slug: string;
    timezone: string;
    landingConfig: IStoreLandingConfig;
  };
  classes: IPublicStoreClassView[];
}

export type IUser = EntityFields & {
  merchantId: string | null;
  storeIds: string[];
  email: string;
  name: string;
  role: UserRole;
  avatarUrl: string;
  isActive: boolean;
};

/** Cuerpo de POST /users (merchantId lo fija el contexto / query para SUPER_ADMIN). */
export type CreateUserRequestDto = {
  email: string;
  password: string;
  name: string;
  role: UserRole;
  storeIds?: string[];
  avatarUrl?: string;
};

export type UpdateUserRequestDto = Partial<
  Pick<IUser, "name" | "email" | "role" | "avatarUrl">
>;

export type AssignUserStoresRequestDto = {
  storeIds: string[];
};

export type IClass = EntityFields & {
  storeId: string;
  merchantId: string;
  name: string;
  description: string;
  instructorId: string;
  capacity: number;
  durationMinutes: number;
  isActive: boolean;
};

export type IClassListItem = IClass & {
  instructorName: string;
  storeName: string;
  /** Presente cuando el API incluye conteo de horarios. */
  schedulesCount?: number;
};

/** Horario en API (sin timestamps en BD). */
export type IClassScheduleApi = {
  id: string;
  classId: string;
  storeId: string;
  merchantId: string;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  validFrom: string;
  validUntil: string | null;
};

export type IClassDetail = IClass & {
  schedules: IClassScheduleApi[];
};

/** Cuerpo de POST /classes */
export type CreateClassRequestDto = {
  storeId: string;
  instructorId: string;
  name: string;
  description?: string;
  capacity: number;
  durationMinutes: number;
};

export type CreateClassScheduleRequestDto = {
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  validFrom: string;
  validUntil?: string;
};

export type IWeeklyScheduleEntry = {
  schedule: IClassScheduleApi;
  class: Pick<
    IClass,
    "id" | "name" | "description" | "capacity" | "durationMinutes"
  >;
  instructor: { id: string; name: string };
};

export type IWeeklyScheduleView = {
  monday: IWeeklyScheduleEntry[];
  tuesday: IWeeklyScheduleEntry[];
  wednesday: IWeeklyScheduleEntry[];
  thursday: IWeeklyScheduleEntry[];
  friday: IWeeklyScheduleEntry[];
  saturday: IWeeklyScheduleEntry[];
  sunday: IWeeklyScheduleEntry[];
};

export type IBooking = EntityFields & {
  classScheduleId: string;
  clientId: string;
  merchantId: string;
  storeId: string;
  date: string;
  status: BookingStatus;
};

/** Reserva en respuestas JSON (fechas como ISO string donde aplica). */
export type IBookingApi = {
  id: string;
  merchantId: string;
  storeId: string;
  classScheduleId: string;
  clientId: string;
  date: string;
  status: BookingStatus;
  createdAt: string;
  updatedAt: string;
};

/** Ítem en GET /bookings paginado (join a clase para mostrar nombre en tablas). */
export type IBookingListItem = IBookingApi & {
  class: Pick<IClass, "id" | "name">;
};

export type IBookingMyItem = IBookingApi & {
  class: Pick<IClass, "id" | "name" | "durationMinutes">;
  store: Pick<IStore, "id" | "name">;
};

/** Detalle de reserva para vista admin (joins mínimos). */
export interface IBookingDetailView {
  booking: IBookingApi;
  class: { id: string; name: string };
  store: { id: string; name: string };
  client: { id: string; name: string; email: string };
  schedule: {
    id: string;
    dayOfWeek: number;
    startTime: string;
    endTime: string;
  };
}

export type CreateBookingRequestDto = {
  classScheduleId: string;
  date: string;
};

export type PatchBookingStatusRequestDto = {
  status: "NO_SHOW" | "COMPLETED";
};

/** Modelo legado / dominio genérico (horario recurrente). */
export type IClassSchedule = EntityFields & {
  classId: string;
  storeId: string;
  merchantId: string;
  startTime: Date;
  endTime: Date;
  dayOfWeek: number;
};

export type CreateMerchantDto = Omit<
  IMerchant,
  "id" | "createdAt" | "updatedAt"
>;

export type UpdateMerchantDto = Partial<CreateMerchantDto>;

export interface IPaginationMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export type CreateStoreDto = Omit<IStore, "id" | "createdAt" | "updatedAt">;

export type UpdateStoreDto = Partial<CreateStoreDto>;

export type CreateUserDto = Omit<IUser, "id" | "createdAt" | "updatedAt">;

export type UpdateUserDto = Partial<CreateUserDto>;

export type CreateClassDto = Omit<IClass, "id" | "createdAt" | "updatedAt">;

export type CreateBookingDto = Omit<
  IBooking,
  "id" | "createdAt" | "updatedAt"
>;
