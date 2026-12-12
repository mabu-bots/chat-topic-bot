import assert from "node:assert/strict";
import test from "node:test";
import { presenceCycleText } from "../src/domain/presence-cycle.js";
import { jstParts, shouldPost } from "../src/domain/schedule.js";

test("timezone: TIMEZONE=UTC では UTC の日付・時刻で判定する", () => {
  const at = new Date("2026-11-19T21:00:00Z");
  assert.equal(jstParts(at, "UTC").date, "2026-11-19");
  assert.equal(jstParts(at, "UTC").minutes, 21 * 60);
  assert.equal(jstParts(at).date, "2026-11-20"); // Asia/Tokyo 既定
  assert.equal(
    shouldPost({ time: "21:00", lastPostedDate: null }, at, "UTC"),
    true,
  );
  assert.equal(
    shouldPost({ time: "21:00", lastPostedDate: "2026-11-19" }, at, "UTC"),
    false,
  );
});

test("timezone: プレゼンスの時刻表示が TIMEZONE に追随する", () => {
  const oddMinute = new Date("2026-11-19T12:01:00Z");
  assert.equal(
    presenceCycleText("Bot", oddMinute.getTime(), oddMinute, "UTC"),
    "Bot | 現在時刻 12:01 UTC",
  );
  assert.equal(
    presenceCycleText("Bot", oddMinute.getTime(), oddMinute),
    "Bot | 現在時刻 21:01 JST",
  );
});
