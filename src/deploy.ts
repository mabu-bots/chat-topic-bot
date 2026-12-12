// Register slash commands without logging in (`npm run deploy`).
import { loadConfig } from "./config/config.js";
import { registerCommands } from "./discord/register-commands.js";
import { createLogger } from "./platform/logger.js";

try {
  const config = loadConfig();
  await registerCommands(config, createLogger(config.logLevel));
} catch (err) {
  console.error(err instanceof Error ? err.message : String(err));
  process.exitCode = 1;
}
