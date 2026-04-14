const YMD_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

export function parseYmd(ymd: string): { y: number; mo: number; d: number } {
  const m = YMD_RE.exec(ymd.trim());
  if (m == null) {
    throw new Error("INVALID_YMD");
  }
  return { y: Number(m[1]), mo: Number(m[2]), d: Number(m[3]) };
}

/** Día de la semana 0–6 (UTC), alineado con `Date.getUTCDay()` y `ClassSchedule.dayOfWeek`. */
export function utcWeekdayFromYmd(ymd: string): number {
  const { y, mo, d } = parseYmd(ymd);
  return new Date(Date.UTC(y, mo - 1, d)).getUTCDay();
}

export function ymdToPrismaDate(ymd: string): Date {
  const { y, mo, d } = parseYmd(ymd);
  return new Date(Date.UTC(y, mo - 1, d));
}

export function prismaDateToYmd(date: Date): string {
  const y = date.getUTCFullYear();
  const mo = String(date.getUTCMonth() + 1).padStart(2, "0");
  const d = String(date.getUTCDate()).padStart(2, "0");
  return `${y}-${mo}-${d}`;
}

export function dateOnlyInValidityRange(
  bookingYmd: string,
  validFrom: Date,
  validUntil: Date | null
): boolean {
  const cur = bookingYmd;
  const from = prismaDateToYmd(validFrom);
  const until =
    validUntil != null ? prismaDateToYmd(validUntil) : "9999-12-31";
  return cur >= from && cur <= until;
}
