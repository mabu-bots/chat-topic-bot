// Structured logger with LOG_LEVEL filtering. No discord.js imports.
export type LogLevel = "debug" | "info" | "warn" | "error";
const ORDER: Record<LogLevel, number> = {
  debug: 10,
  info: 20,
  warn: 30,
  error: 40,
};
export interface Logger {
  debug(message: string, ...args: unknown[]): void;
  info(message: string, ...args: unknown[]): void;
  warn(message: string, ...args: unknown[]): void;
  error(message: string, ...args: unknown[]): void;
}
export function parseLogLevel(raw: string | undefined): LogLevel {
  const v = (raw ?? "info").trim().toLowerCase();
  if (v === "debug" || v === "info" || v === "warn" || v === "error") return v;
  throw new Error(
    `環境変数 LOG_LEVEL の値 "${raw}" が不正です (debug|info|warn|error)`,
  );
}
export function createLogger(level: LogLevel = "info"): Logger {
  const emit = (lvl: LogLevel, message: string, args: unknown[]): void => {
    if (ORDER[lvl] < ORDER[level]) return;
    const line = `[${lvl}] ${new Date().toISOString()} ${message}`;
    if (lvl === "error") console.error(line, ...args);
    else if (lvl === "warn") console.warn(line, ...args);
    else console.log(line, ...args);
  };
  return {
    debug: (m, ...a) => emit("debug", m, a),
    info: (m, ...a) => emit("info", m, a),
    warn: (m, ...a) => emit("warn", m, a),
    error: (m, ...a) => emit("error", m, a),
  };
}
