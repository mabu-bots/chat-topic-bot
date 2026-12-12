import assert from "node:assert/strict";
import test from "node:test";
import { loadConfig } from "../src/config/config.js";

const base = (): NodeJS.ProcessEnv => ({
  DISCORD_TOKEN: "dummy-token",
  CLIENT_ID: "1".repeat(18),
});

test("config: 既定値は Asia/Tokyo・定期投稿 off・data/state.json", () => {
  const config = loadConfig(base());
  assert.equal(config.timeZone, "Asia/Tokyo");
  assert.equal(config.scheduledPostsEnabled, false);
  assert.equal(config.statePath, "data/state.json");
  assert.equal(config.guildId, null);
  assert.equal(config.logLevel, "info");
});

test("config: SCHEDULED_POSTS_ENABLED=true で定期投稿を有効化できる", () => {
  const config = loadConfig({ ...base(), SCHEDULED_POSTS_ENABLED: "true" });
  assert.equal(config.scheduledPostsEnabled, true);
});

test("config: TIMEZONE を変更できる", () => {
  const config = loadConfig({ ...base(), TIMEZONE: "UTC" });
  assert.equal(config.timeZone, "UTC");
});

test("config: 不正な TIMEZONE は起動時にエラーになる", () => {
  assert.throws(
    () => loadConfig({ ...base(), TIMEZONE: "Not/AZone" }),
    /TIMEZONE/,
  );
});

test("config: トークン欠落と未知の類似キーはエラーになる", () => {
  assert.throws(
    () => loadConfig({ CLIENT_ID: "1".repeat(18) }),
    /DISCORD_TOKEN/,
  );
  assert.throws(
    () => loadConfig({ ...base(), DISCORD_TOKNE: "x" }),
    /未知の環境変数/,
  );
});
