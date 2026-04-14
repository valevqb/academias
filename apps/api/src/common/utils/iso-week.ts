import { BadRequestException } from "@nestjs/common";

/**
 * Lunes 00:00 UTC de la semana ISO indicada (`YYYY-Www`, p. ej. `2025-W03`).
 */
export function parseIsoWeekMondayUtc(weekParam: string): Date {
  const trimmed = weekParam.trim();
  const m = /^(\d{4})-W(\d{2})$/.exec(trimmed);
  if (m == null) {
    throw new BadRequestException(
      "Invalid week format: expected YYYY-Www (e.g. 2025-W03)"
    );
  }
  const year = Number(m[1]);
  const week = Number(m[2]);
  if (week < 1 || week > 53) {
    throw new BadRequestException("Invalid ISO week number");
  }

  const jan4 = new Date(Date.UTC(year, 0, 4));
  const jan4Dow = jan4.getUTCDay() || 7;
  const week1Monday = new Date(jan4);
  week1Monday.setUTCDate(jan4.getUTCDate() - (jan4Dow - 1));

  const monday = new Date(week1Monday);
  monday.setUTCDate(week1Monday.getUTCDate() + (week - 1) * 7);
  return monday;
}
