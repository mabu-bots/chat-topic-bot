// READY watchdog decision logic (pure). Adapter: src/discord/watchdog.ts.
export const NOT_READY_LIMIT_MS = 120_000;
export const WATCHDOG_INTERVAL_MS = 30_000;
export class ReadyWatchdog {
  private notReadySinceMs: number | null;
  constructor(now: number) {
    this.notReadySinceMs = now;
  }
  observe(isReady: boolean, now: number): void {
    if (isReady) this.notReadySinceMs = null;
    else if (this.notReadySinceMs === null) this.notReadySinceMs = now;
  }
  isExpired(now: number, limitMs: number): boolean {
    return (
      this.notReadySinceMs !== null && now - this.notReadySinceMs >= limitMs
    );
  }
  onFire(now: number): void {
    this.notReadySinceMs = now;
  }
}
