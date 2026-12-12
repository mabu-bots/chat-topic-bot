// discord.js adapter for the presence cycle (logic: domain/presence-cycle.ts).
// Values are computed for the next minute boundary and sent 200ms early.
import { ActivityType, type Client } from "discord.js";
import {
  nextPresenceSend,
  presenceCycleText,
} from "../domain/presence-cycle.js";
import { DEFAULT_TIME_ZONE } from "../domain/zoned-time.js";
import type { Logger } from "../platform/logger.js";
let startedAtMs: number | null = null;
let timer: ReturnType<typeof setTimeout> | null = null;
let activeTimeZone = DEFAULT_TIME_ZONE;
export function currentPresenceText(client: Client): string {
  const name = client.user?.username ?? "";
  return presenceCycleText(
    name,
    startedAtMs ?? Date.now(),
    new Date(),
    activeTimeZone,
  );
}
export function startPresenceCycle(
  client: Client,
  timeZone: string = DEFAULT_TIME_ZONE,
  logger?: Logger,
): () => void {
  activeTimeZone = timeZone;
  if (startedAtMs === null) startedAtMs = Date.now();
  const apply = (at: Date): void => {
    if (!client.user || startedAtMs === null) return;
    const text = presenceCycleText(
      client.user.username,
      startedAtMs,
      at,
      timeZone,
    );
    try {
      client.user.setActivity(text, { type: ActivityType.Playing });
      logger?.debug(`[presence-cycle] ${text}`);
    } catch (error) {
      logger?.error("[presence-cycle] presence update failed:", error);
    }
  };
  apply(new Date());
  if (timer === null) {
    const scheduleNext = (): void => {
      const { sendAt, boundary } = nextPresenceSend(Date.now());
      timer = setTimeout(
        () => {
          apply(new Date(boundary));
          scheduleNext();
        },
        Math.max(0, sendAt - Date.now()),
      );
      timer.unref?.();
    };
    scheduleNext();
  }
  return () => {
    if (timer !== null) clearTimeout(timer);
    timer = null;
  };
}
