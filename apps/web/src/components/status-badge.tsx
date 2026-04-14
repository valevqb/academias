import type { BookingStatus, MerchantStatus } from "@gym-platform/types";

import { MERCHANT_STATUS_LABELS } from "@/lib/merchant-status-options";

const BOOKING_STYLES: Record<BookingStatus, string> = {
  CONFIRMED: "bg-emerald-500/15 text-emerald-300 ring-emerald-500/30",
  CANCELLED: "bg-slate-500/15 text-slate-400 ring-slate-500/30",
  NO_SHOW: "bg-amber-500/15 text-amber-300 ring-amber-500/30",
  COMPLETED: "bg-sky-500/15 text-sky-300 ring-sky-500/30",
};

const MERCHANT_STYLES: Record<MerchantStatus, string> = {
  ACTIVE: "bg-emerald-500/15 text-emerald-300 ring-emerald-500/30",
  SUSPENDED: "bg-red-500/15 text-red-300 ring-red-500/30",
  TRIAL: "bg-amber-500/15 text-amber-300 ring-amber-500/30",
};

export type IStatusBadgeProps =
  | { kind: "merchant"; status: MerchantStatus | string }
  | { kind: "store"; isActive: boolean }
  | { kind: "booking"; status: BookingStatus | string };

export function StatusBadge(props: IStatusBadgeProps) {
  if (props.kind === "booking") {
    const st = props.status as BookingStatus;
    const cls =
      BOOKING_STYLES[st] ??
      "bg-slate-500/15 text-slate-300 ring-slate-500/30";
    return (
      <span
        className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${cls}`}
      >
        {props.status}
      </span>
    );
  }

  if (props.kind === "store") {
    const cls = props.isActive
      ? "bg-emerald-500/15 text-emerald-300 ring-emerald-500/30"
      : "bg-slate-500/15 text-slate-400 ring-slate-500/30";
    return (
      <span
        className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${cls}`}
      >
        {props.isActive ? "Activa" : "Inactiva"}
      </span>
    );
  }

  const merchantStatus = props.status as MerchantStatus;
  const cls =
    MERCHANT_STYLES[merchantStatus] ??
    "bg-slate-500/15 text-slate-300 ring-slate-500/30";

  const label =
    MERCHANT_STATUS_LABELS[merchantStatus as MerchantStatus] ?? props.status;

  return (
    <span
      className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${cls}`}
    >
      {label}
    </span>
  );
}
