import type { IPublicStoreClassView } from "@gym-platform/types";

/** dayOfWeek en BD: 1 = lunes … 6 = sábado (domingo 0 u omitido no entra en la grilla). */
export const WEEKDAY_COLUMNS: readonly { day: number; label: string; short: string }[] = [
  { day: 1, label: "Lunes", short: "Lun" },
  { day: 2, label: "Martes", short: "Mar" },
  { day: 3, label: "Miércoles", short: "Mié" },
  { day: 4, label: "Jueves", short: "Jue" },
  { day: 5, label: "Viernes", short: "Vie" },
  { day: 6, label: "Sábado", short: "Sáb" },
] as const;

export interface IScheduleCardModel {
  className: string;
  startTime: string;
  endTime: string;
  instructorName?: string;
  capacity: number;
}

export function isScheduleCurrentlyValid(
  validFrom: string,
  validUntil: string | null,
  reference: Date
): boolean {
  const start = Date.parse(validFrom);
  if (Number.isNaN(start) || reference.getTime() < start) {
    return false;
  }
  if (validUntil != null && validUntil !== "") {
    const end = Date.parse(validUntil);
    if (!Number.isNaN(end) && reference.getTime() > end) {
      return false;
    }
  }
  return true;
}

/** Agrupa instancias de clase por día (solo lunes–sábado) y filtra vigencia. */
export function buildWeeklyScheduleGrid(
  classes: IPublicStoreClassView[],
  reference: Date
): Map<number, IScheduleCardModel[]> {
  const map = new Map<number, IScheduleCardModel[]>();
  for (const col of WEEKDAY_COLUMNS) {
    map.set(col.day, []);
  }

  for (const cls of classes) {
    for (const sch of cls.schedules) {
      if (sch.dayOfWeek < 1 || sch.dayOfWeek > 6) {
        continue;
      }
      if (!isScheduleCurrentlyValid(sch.validFrom, sch.validUntil, reference)) {
        continue;
      }
      const list = map.get(sch.dayOfWeek);
      if (list == null) {
        continue;
      }
      list.push({
        className: cls.name,
        startTime: sch.startTime,
        endTime: sch.endTime,
        instructorName: cls.instructorName,
        capacity: cls.capacity,
      });
    }
  }

  for (const col of WEEKDAY_COLUMNS) {
    const list = map.get(col.day);
    if (list == null) {
      continue;
    }
    list.sort((a, b) => a.startTime.localeCompare(b.startTime));
  }

  return map;
}
