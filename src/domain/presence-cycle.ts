// Presence cycle text/timing (pure; adapter in src/discord/presence-cycle.ts).
// Playing, alternating every minute: elapsed time / current clock (TIMEZONE).
import { DEFAULT_TIME_ZONE, timeZoneLabel, zonedParts } from "./zoned-time.js";
export const PRESENCE_SEND_LEAD_MS = 200;
const MINUTE_MS = 60_000;
export function formatElapsedMinutes(ms: number): string {
  const totalMinutes = Math.max(0, Math.floor(ms / MINUTE_MS));
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (hours === 0) return `${minutes}分`;
  return `${hours}時間${String(minutes).padStart(2, "0")}分`;
}
export function presenceCycleText(
  botName: string,
  startedAt: number,
  at: Date,
  timeZone: string = DEFAULT_TIME_ZONE,
): string {
  const phase = Math.floor(at.getTime() / MINUTE_MS) % 2;
  if (phase === 1) {
    const p = zonedParts(at, timeZone);
    const hh = String(p.hour).padStart(2, "0");
    const mm = String(p.minute).padStart(2, "0");
    return `${botName} | 現在時刻 ${hh}:${mm} ${timeZoneLabel(timeZone)}`;
  }
  return `${botName} | 起動して ${formatElapsedMinutes(at.getTime() - startedAt)}`;
}
export function nextPresenceSend(nowMs: number): {
  sendAt: number;
  boundary: number;
} {
  let boundary = Math.floor(nowMs / MINUTE_MS) * MINUTE_MS + MINUTE_MS;
  let sendAt = boundary - PRESENCE_SEND_LEAD_MS;
  if (sendAt <= nowMs) {
    boundary += MINUTE_MS;
    sendAt = boundary - PRESENCE_SEND_LEAD_MS;
  }
  return { sendAt, boundary };
}
