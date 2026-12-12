// Daily-post schedule decision (pure logic). Dates/times are evaluated in
// the configured timezone (TIMEZONE env, default Asia/Tokyo).
import { DEFAULT_TIME_ZONE, zonedParts } from "./zoned-time.js";

export function parseTimeOption(raw: string): string | null {
  const match = /^(\d{1,2}):(\d{2})$/.exec(raw.trim());
  if (!match) return null;
  const hour = Number(match[1]);
  const minute = Number(match[2]);
  if (hour > 23 || minute > 59) return null;
  return `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
}

// "HH:MM" を 0 時からの分数へ。不正な値は 21:00 扱い（登録時に検証済みの前提）
export function timeToMinutes(time: string): number {
  const normalized = parseTimeOption(time) ?? "21:00";
  const [hour, minute] = normalized.split(":").map(Number);
  return hour * 60 + minute;
}

export interface JstParts {
  date: string;
  minutes: number;
  label: string;
}

export function jstParts(
  now: Date,
  timeZone: string = DEFAULT_TIME_ZONE,
): JstParts {
  const p = zonedParts(now, timeZone);
  const label = new Intl.DateTimeFormat("ja-JP", {
    timeZone,
    year: "numeric",
    month: "long",
    day: "numeric",
    weekday: "short",
  }).format(now);
  return {
    date: `${p.year}-${String(p.month).padStart(2, "0")}-${String(p.day).padStart(2, "0")}`,
    minutes: p.hour * 60 + p.minute,
    label,
  };
}

export interface ScheduleLike {
  time: string;
  lastPostedDate: string | null;
}

export function shouldPost(
  reg: ScheduleLike,
  now: Date,
  timeZone: string = DEFAULT_TIME_ZONE,
): boolean {
  const parts = jstParts(now, timeZone);
  if (reg.lastPostedDate === parts.date) return false;
  return parts.minutes >= timeToMinutes(reg.time);
}

// Discord API error codes that will not recover by retrying:
// 10003 Unknown Channel / 50001 Missing Access / 50013 Missing Permissions
const PERMANENT_ERROR_CODES: ReadonlySet<number> = new Set([
  10003, 50001, 50013,
]);

export function isPermanentPostError(err: unknown): boolean {
  if (typeof err !== "object" || err === null) return false;
  const code = (err as { code?: unknown }).code;
  return typeof code === "number" && PERMANENT_ERROR_CODES.has(code);
}
