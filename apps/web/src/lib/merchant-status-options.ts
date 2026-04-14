import type { MerchantStatus } from "@gym-platform/types";

export const MERCHANT_STATUS_LABELS: Record<MerchantStatus, string> = {
  TRIAL: "Prueba",
  ACTIVE: "Activa",
  SUSPENDED: "Suspendida",
};

/** Opciones para selects al crear una organización. */
export const MERCHANT_STATUS_FORM_OPTIONS: {
  value: MerchantStatus;
  label: string;
}[] = [
  { value: "TRIAL", label: MERCHANT_STATUS_LABELS.TRIAL },
  { value: "ACTIVE", label: MERCHANT_STATUS_LABELS.ACTIVE },
  { value: "SUSPENDED", label: MERCHANT_STATUS_LABELS.SUSPENDED },
];
