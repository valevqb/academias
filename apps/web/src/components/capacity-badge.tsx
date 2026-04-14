export interface ICapacityBadgeProps {
  /** Reservas confirmadas (u ocupación actual). */
  filled: number;
  /** Capacidad máxima. */
  capacity: number;
}

function ratioTone(ratio: number): string {
  if (ratio >= 1) {
    return "bg-red-500/20 text-red-300 ring-red-500/40";
  }
  if (ratio >= 0.85) {
    return "bg-amber-500/20 text-amber-300 ring-amber-500/40";
  }
  if (ratio >= 0.5) {
    return "bg-sky-500/15 text-sky-300 ring-sky-500/35";
  }
  return "bg-emerald-500/15 text-emerald-300 ring-emerald-500/35";
}

export function CapacityBadge({ filled, capacity }: ICapacityBadgeProps) {
  const cap = Math.max(1, capacity);
  const ratio = filled / cap;
  const cls = ratioTone(ratio);
  return (
    <span
      className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${cls}`}
      title={`${filled} de ${capacity} cupos`}
    >
      {filled}/{capacity}
    </span>
  );
}
