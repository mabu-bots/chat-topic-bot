// Composition/wiring: client, command handling, daily topic loop.
// Scheduled posting is opt-in via SCHEDULED_POSTS_ENABLED (safe default off).
import {
  Client,
  Events,
  GatewayIntentBits,
  type TextChannel,
} from "discord.js";
import { loadConfig } from "../config/config.js";
import { buildPool, formatDailyMessage, pickTopic } from "../domain/picker.js";
import {
  isPermanentPostError,
  jstParts,
  shouldPost,
} from "../domain/schedule.js";
import { logExecution } from "../platform/execution-log.js";
import { createLogger, type Logger } from "../platform/logger.js";
import { Store, type ChannelRegistration } from "../platform/store.js";
import { commandData, handleCommand } from "./commands.js";
import { startPresenceCycle } from "./presence-cycle.js";
import { registerCommands } from "./register-commands.js";
import { attachReadyWatchdog } from "./watchdog.js";

void commandData; // re-exported via register-commands; kept for parity checks

export async function main(): Promise<void> {
  const config = loadConfig();
  const logger = createLogger(config.logLevel);
  const store = new Store(config.statePath);
  const client = new Client({
    intents: [GatewayIntentBits.Guilds],
    allowedMentions: { parse: [] },
  });
  const stops: Array<() => void> = [];
  stops.push(attachReadyWatchdog(client, { log: (m) => logger.error(m) }));

  process.on("unhandledRejection", (reason) => {
    logger.error("未処理の Promise rejection を検知しました:", reason);
  });
  const shutdown = (signal: string): void => {
    logger.info(`${signal} を受信したため終了します`);
    for (const stop of stops) stop();
    client.destroy();
    process.exit(0);
  };
  process.once("SIGINT", () => shutdown("SIGINT"));
  process.once("SIGTERM", () => shutdown("SIGTERM"));

  const unregisterBrokenChannel = (
    reg: ChannelRegistration,
    reason: string,
  ): void => {
    if (store.removeChannel(reg.guildId, reg.channelId)) {
      logger.warn(
        `投稿先チャンネル ${reg.channelId} は恒常的に投稿できないため登録を解除しました: ${reason}`,
      );
    }
  };

  const postDailyIfDue = async (
    reg: ChannelRegistration,
    now: Date,
  ): Promise<void> => {
    if (!shouldPost(reg, now, config.timeZone)) return;
    let channel;
    try {
      channel = await client.channels.fetch(reg.channelId);
    } catch (err) {
      if (isPermanentPostError(err)) {
        unregisterBrokenChannel(
          reg,
          err instanceof Error ? err.message : String(err),
        );
      } else {
        logger.warn(`投稿先チャンネル ${reg.channelId} の取得に失敗しました`);
      }
      return;
    }
    if (!channel || !channel.isTextBased() || !("send" in channel)) {
      unregisterBrokenChannel(reg, "テキストチャンネルとして見つかりません");
      return;
    }
    const pool = buildPool(store.addedTopicsForGuild(reg.guildId));
    const result = pickTopic(pool, store.recentFor(reg.guildId));
    if (!result) return;
    const parts = jstParts(now, config.timeZone);
    try {
      await (channel as TextChannel).send({
        content: formatDailyMessage(result.picked, parts.label),
        allowedMentions: { parse: [] },
      });
    } catch (err) {
      if (isPermanentPostError(err)) {
        unregisterBrokenChannel(
          reg,
          err instanceof Error ? err.message : String(err),
        );
        return;
      }
      throw err;
    }
    // At-least-once by design (same as original): record after sending.
    store.setRecent(reg.guildId, result.nextRecent);
    store.markPosted(reg.guildId, reg.channelId, parts.date);
    logger.info(
      `今日のお題を投稿しました: ${result.picked.text} -> #${reg.channelId}`,
    );
  };

  const startDailyLoop = (): (() => void) => {
    let tickRunning = false;
    const tick = async (): Promise<void> => {
      if (tickRunning) return;
      tickRunning = true;
      try {
        const now = new Date();
        for (const reg of [...store.data.channels]) {
          try {
            await postDailyIfDue(reg, now);
          } catch (err) {
            logger.warn(
              `お題の投稿に失敗しました (#${reg.channelId}): ${err instanceof Error ? err.message : String(err)}`,
            );
          }
        }
      } finally {
        tickRunning = false;
      }
    };
    const timer = setInterval(() => void tick(), 60_000);
    void tick();
    return () => clearInterval(timer);
  };

  client.once(Events.ClientReady, (readyClient) => {
    stops.push(startPresenceCycle(readyClient, config.timeZone, logger));
    logger.info(
      `ログインしました: ${readyClient.user.tag} / 投稿先登録 ${store.data.channels.length} 件 / 追加お題 ${store.data.addedTopics.length} 件`,
    );
    if (config.scheduledPostsEnabled) {
      stops.push(startDailyLoop());
      logger.info("毎日のお題投稿ループを開始しました (1分間隔でチェック)");
    } else {
      logger.info(
        "毎日のお題投稿は無効です (有効化するには SCHEDULED_POSTS_ENABLED=true を設定してください)",
      );
    }
  });

  client.on(Events.InteractionCreate, async (interaction) => {
    if (!interaction.isChatInputCommand()) return;
    const meta = {
      cmd: interaction.commandName,
      route: "slash" as const,
      guildId: interaction.guildId,
      channelId: interaction.channelId,
      userId: interaction.user.id,
    };
    try {
      await handleCommand(interaction, store);
      logExecution({ ...meta, ok: true });
    } catch (err) {
      logExecution({ ...meta, ok: false, error: err });
      logger.error("コマンド処理でエラーが発生しました:", err);
      const message =
        "処理中にエラーが発生しました。時間をおいて再度お試しください。";
      if (interaction.deferred || interaction.replied) {
        await interaction
          .editReply({ content: message, allowedMentions: { parse: [] } })
          .catch(() => undefined);
      } else {
        await interaction
          .reply({
            content: message,
            ephemeral: true,
            allowedMentions: { parse: [] },
          })
          .catch(() => undefined);
      }
    }
  });

  try {
    await registerCommands(config, logger);
  } catch (err) {
    logger.error("コマンド登録に失敗しました (ログインは続行します):", err);
  }
  await client.login(config.token);
}

export type { Logger };
