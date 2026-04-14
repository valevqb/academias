import { parseYmd } from "./booking-dates";

type LocalParts = { y: number; mo: number; d: number; h: number; mi: number };

/**
 * Convierte fecha local de tienda + hora "HH:mm" a instante UTC (Intl + búsqueda binaria).
 */
export function zonedWallTimeToUtc(
  ymd: string,
  hhmm: string,
  timeZone: string
): Date {
  const { y, mo, d } = parseYmd(ymd);
  const [h, mi] = hhmm.split(":").map(Number);
  const target: LocalParts = { y, mo, d, h, mi };

  const formatter = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  });

  const read = (ms: number): LocalParts => {
    const parts = formatter.formatToParts(new Date(ms));
    const g = (t: Intl.DateTimeFormatPartTypes): number =>
      Number(parts.find((p) => p.type === t)?.value);
    return {
      y: g("year"),
      mo: g("month"),
      d: g("day"),
      h: g("hour"),
      mi: g("minute"),
    };
  };

  const cmp = (a: LocalParts, b: LocalParts): number => {
    if (a.y !== b.y) {
      return a.y < b.y ? -1 : 1;
    }
    if (a.mo !== b.mo) {
      return a.mo < b.mo ? -1 : 1;
    }
    if (a.d !== b.d) {
      return a.d < b.d ? -1 : 1;
    }
    if (a.h !== b.h) {
      return a.h < b.h ? -1 : 1;
    }
    if (a.mi !== b.mi) {
      return a.mi < b.mi ? -1 : 1;
    }
    return 0;
  };

  let lo = Date.UTC(y, mo - 1, d - 1, 0, 0, 0);
  let hi = Date.UTC(y, mo - 1, d + 2, 23, 59, 59);

  for (let i = 0; i < 48; i++) {
    const mid = Math.floor((lo + hi) / 2);
    const c = cmp(read(mid), target);
    if (c === 0) {
      return new Date(mid);
    }
    if (c < 0) {
      lo = mid + 1;
    } else {
      hi = mid - 1;
    }
  }

  return new Date(Date.UTC(y, mo - 1, d, h, mi, 0));
}
