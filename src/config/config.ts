// Env parsing + validation. Old env var names are kept as primary names;
// new variables are additive. Unknown keys that look like typos of known
// variables fail fast instead of being silently ignored.
import { DEFAULT_TIME_ZONE, isValidTimeZone } from "../domain/zoned-time.js";
import { parseLogLevel, type LogLevel } from "../platform/logger.js";

export interface Config {
  token: string;
  clientId: string;
  guildId: string | null;
  statePath: string;
  /** IANA timezone for scheduled posts / date interpretation. Default Asia/Tokyo. */
  timeZone: string;
  logLevel: LogLevel;
  /** Safe default: scheduled posting stays off until explicitly enabled. */
  scheduledPostsEnabled: boolean;
}
const KNOWN_KEYS: ReadonlySet<string> = new Set([
  "DISCORD_TOKEN",
  "CLIENT_ID",
  "GUILD_ID",
  "STATE_PATH",
  "TIMEZONE",
  "LOG_LEVEL",
  "SCHEDULED_POSTS_ENABLED",
]);
const KNOWN_PREFIXES: readonly string[] = [
  "DISCORD_",
  "CLIENT_",
  "GUILD_",
  "STATE_",
  "TIMEZONE",
  "LOG_",
  "SCHEDULED_",
];
function checkUnknownKeys(env: NodeJS.ProcessEnv): void {
  const unknown = Object.keys(env).filter(
    (key) =>
      !KNOWN_KEYS.has(key) && KNOWN_PREFIXES.some((p) => key.startsWith(p)),
  );
  if (unknown.length > 0) {
    throw new Error(
      `未知の環境変数があります (タイプミスの可能性): ${unknown.join(", ")}。対応する変数は .env.example を参照してください`,
    );
  }
}
function required(env: NodeJS.ProcessEnv, name: string): string {
  const value = env[name]?.trim();
  if (!value)
    throw new Error(
      `環境変数 ${name} が設定されていません (.env を確認してください)`,
    );
  return value;
}
function optional(env: NodeJS.ProcessEnv, name: string): string | null {
  const value = env[name]?.trim();
  return value ? value : null;
}
function snowflake(name: string, value: string): string {
  if (!/^\d{17,20}$/.test(value)) {
    throw new Error(`環境変数 ${name} の値が Discord ID の形式ではありません`);
  }
  return value;
}
export function parseBoolean(
  name: string,
  raw: string | undefined,
  fallback: boolean,
): boolean {
  if (raw === undefined || raw.trim() === "") return fallback;
  const v = raw.trim().toLowerCase();
  if (["true", "1", "yes", "on"].includes(v)) return true;
  if (["false", "0", "no", "off"].includes(v)) return false;
  throw new Error(`環境変数 ${name} の値 "${raw}" が不正です (true/false)`);
}
export function loadConfig(env: NodeJS.ProcessEnv = process.env): Config {
  checkUnknownKeys(env);
  const timeZone = optional(env, "TIMEZONE") ?? DEFAULT_TIME_ZONE;
  if (!isValidTimeZone(timeZone)) {
    throw new Error(
      `環境変数 TIMEZONE の値 "${timeZone}" は有効な IANA タイムゾーンではありません (例: Asia/Tokyo)`,
    );
  }
  const guildId = optional(env, "GUILD_ID");
  return {
    token: required(env, "DISCORD_TOKEN"),
    clientId: snowflake("CLIENT_ID", required(env, "CLIENT_ID")),
    guildId: guildId === null ? null : snowflake("GUILD_ID", guildId),
    statePath: optional(env, "STATE_PATH") ?? "data/state.json",
    timeZone,
    logLevel: parseLogLevel(env.LOG_LEVEL),
    scheduledPostsEnabled: parseBoolean(
      "SCHEDULED_POSTS_ENABLED",
      env.SCHEDULED_POSTS_ENABLED,
      false,
    ),
  };
}
