const STORAGE_KEY = "gym_platform_super_admin_merchant_id";

const UUID_V4_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function isValidUuidV4(value: string): boolean {
  return UUID_V4_RE.test(value.trim());
}

/** Última organización elegida por un superadministrador (solo cliente). */
export function readStoredSuperAdminMerchantId(): string | undefined {
  if (typeof window === "undefined") {
    return undefined;
  }
  const raw = window.localStorage.getItem(STORAGE_KEY);
  if (raw == null || raw.trim() === "") {
    return undefined;
  }
  const id = raw.trim();
  if (!isValidUuidV4(id)) {
    window.localStorage.removeItem(STORAGE_KEY);
    return undefined;
  }
  return id;
}

export function writeStoredSuperAdminMerchantId(id: string): void {
  if (typeof window === "undefined") {
    return;
  }
  const t = id.trim();
  if (!isValidUuidV4(t)) {
    return;
  }
  window.localStorage.setItem(STORAGE_KEY, t);
}

export function clearStoredSuperAdminMerchantId(): void {
  if (typeof window === "undefined") {
    return;
  }
  window.localStorage.removeItem(STORAGE_KEY);
}
