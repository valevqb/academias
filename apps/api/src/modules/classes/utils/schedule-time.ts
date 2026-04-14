import { BadRequestException } from "@nestjs/common";

export function timeToMinutes(hhmm: string): number {
  const parts = hhmm.trim().split(":");
  if (parts.length !== 2) {
    throw new BadRequestException(
      "startTime and endTime must use HH:mm (24h)"
    );
  }
  const h = Number(parts[0]);
  const m = Number(parts[1]);
  if (
    !Number.isInteger(h) ||
    !Number.isInteger(m) ||
    h < 0 ||
    h > 23 ||
    m < 0 ||
    m > 59
  ) {
    throw new BadRequestException("Invalid time values");
  }
  return h * 60 + m;
}

export function timeIntervalsOverlapMinutes(
  aStart: number,
  aEnd: number,
  bStart: number,
  bEnd: number
): boolean {
  return aStart < bEnd && bStart < aEnd;
}

export function utcDateKey(d: Date): string {
  return d.toISOString().slice(0, 10);
}

export function validityRangesOverlap(
  aFrom: Date,
  aUntil: Date | null,
  bFrom: Date,
  bUntil: Date | null
): boolean {
  const aEnd = aUntil ?? new Date(8_640_000_000_000_000);
  const bEnd = bUntil ?? new Date(8_640_000_000_000_000);
  return aFrom.getTime() <= bEnd.getTime() && bFrom.getTime() <= aEnd.getTime();
}
