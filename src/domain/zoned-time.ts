// Timezone-aware calendar helpers (pure logic, no discord.js).
// Default timezone is Asia/Tokyo for parity; override with TIMEZONE env.
export const DEFAULT_TIME_ZONE = "Asia/Tokyo";
export interface ZonedParts {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
  isoWeekday: number; // 0 = Monday .. 6 = Sunday
}
const formatters = new Map<string, Intl.DateTimeFormat>();
function formatter(timeZone: string): Intl.DateTimeFormat {
  let f = formatters.get(timeZone);
  if (!f) {
    f = new Intl.DateTimeFormat("en-US", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hourCycle: "h23",
    });
    formatters.set(timeZone, f);
  }
  return f;
}
export function isValidTimeZone(timeZone: string): boolean {
  try {
    formatter(timeZone);
    return true;
  } catch {
    return false;
  }
}
export function zonedParts(
  instant: Date,
  timeZone: string = DEFAULT_TIME_ZONE,
): ZonedParts {
  const fields: Record<string, string> = {};
  for (const part of formatter(timeZone).formatToParts(instant)) {
    if (part.type !== "literal") fields[part.type] = part.value;
  }
  const year = Number(fields.year),
    month = Number(fields.month),
    day = Number(fields.day);
  const utcDay = new Date(Date.UTC(year, month - 1, day)).getUTCDay();
  return {
    year,
    month,
    day,
    hour: Number(fields.hour) % 24,
    minute: Number(fields.minute),
    second: Number(fields.second),
    isoWeekday: (utcDay + 6) % 7,
  };
}
/** Epoch ms for a wall-clock time in the given timezone. */
export function wallTimeToEpoch(
  wall: {
    year: number;
    month: number;
    day: number;
    hour: number;
    minute: number;
    second?: number;
  },
  timeZone: string = DEFAULT_TIME_ZONE,
): number {
  const target = Date.UTC(
    wall.year,
    wall.month - 1,
    wall.day,
    wall.hour,
    wall.minute,
    wall.second ?? 0,
  );
  let guess = target;
  for (let i = 0; i < 3; i++) {
    const p = zonedParts(new Date(guess), timeZone);
    const asUtc = Date.UTC(
      p.year,
      p.month - 1,
      p.day,
      p.hour,
      p.minute,
      p.second,
    );
    const next = guess + (target - asUtc);
    if (next === guess) break;
    guess = next;
  }
  return guess;
}
export function timeZoneLabel(timeZone: string): string {
  return timeZone === DEFAULT_TIME_ZONE ? "JST" : timeZone;
}
