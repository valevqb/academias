/**
 * Fechas de lunes a domingo como `YYYY-MM-DD` (UTC) para una semana ISO `YYYY-Www`.
 * Alineado con la lógica del API (`parseIsoWeekMondayUtc`).
 */
export function getWeekDateStringsIso(weekParam: string): string[] {
  const trimmed = weekParam.trim();
  const match = /^(\d{4})-W(\d{2})$/.exec(trimmed);
  if (match == null) {
    throw new Error(`Semana inválida: ${weekParam}`);
  }
  const year = Number(match[1]);
  const week = Number(match[2]);
  if (week < 1 || week > 53) {
    throw new Error("Número de semana ISO inválido");
  }

  const jan4 = new Date(Date.UTC(year, 0, 4));
  const jan4Dow = jan4.getUTCDay() || 7;
  const week1Monday = new Date(jan4);
  week1Monday.setUTCDate(jan4.getUTCDate() - (jan4Dow - 1));

  const monday = new Date(week1Monday);
  monday.setUTCDate(week1Monday.getUTCDate() + (week - 1) * 7);

  const out: string[] = [];
  for (let d = 0; d < 7; d += 1) {
    const dt = new Date(monday);
    dt.setUTCDate(monday.getUTCDate() + d);
    const y = dt.getUTCFullYear();
    const mo = String(dt.getUTCMonth() + 1).padStart(2, "0");
    const day = String(dt.getUTCDate()).padStart(2, "0");
    out.push(`${y}-${mo}-${day}`);
  }
  return out;
}

/** Etiqueta corta para cabeceras (ej. "Lun 14"). */
export function formatWeekdayLabel(ymd: string): string {
  const [y, m, d] = ymd.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  const w = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"][dt.getUTCDay()] ?? "";
  return `${w} ${d}`;
}
