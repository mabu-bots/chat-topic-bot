// Slash command registration (startup + `npm run deploy`).
import { REST, Routes } from "discord.js";
import type { Config } from "../config/config.js";
import type { Logger } from "../platform/logger.js";
import { commandData } from "./commands.js";

export async function registerCommands(
  config: Config,
  logger: Logger,
): Promise<void> {
  const rest = new REST({ version: "10" }).setToken(config.token);
  if (config.guildId) {
    await rest.put(
      Routes.applicationGuildCommands(config.clientId, config.guildId),
      {
        body: commandData,
      },
    );
    logger.info(`コマンドをギルド ${config.guildId} に登録しました`);
  } else {
    await rest.put(Routes.applicationCommands(config.clientId), {
      body: commandData,
    });
    logger.info("コマンドをグローバルに登録しました");
  }
}
