// ==========================================
// 🧪 テスト: コマンド実行ログの整形
// ==========================================
import assert from "node:assert/strict";
import test from "node:test";
import {
  formatExecutionLog,
  summarizeError,
} from "../src/platform/execution-log.js";

const NOW = new Date("2026-11-22T15:07:44.123Z");

test("成功時はメタ情報のみの1行になる（入力テキストは含まない）", () => {
  const line = formatExecutionLog(
    {
      cmd: "topic",
      route: "slash",
      guildId: "111",
      channelId: "222",
      userId: "333",
      ok: true,
    },
    NOW,
  );
  assert.equal(
    line,
    "[exec] 2026-11-22T15:07:44.123Z cmd=topic route=slash guild=111 channel=222 user=333 result=ok",
  );
});

test("DM（guild なし）は '-' 表記になる", () => {
  const line = formatExecutionLog(
    {
      cmd: "topic",
      route: "slash",
      guildId: null,
      channelId: null,
      userId: "333",
      ok: true,
    },
    NOW,
  );
  assert.equal(
    line,
    "[exec] 2026-11-22T15:07:44.123Z cmd=topic route=slash guild=- channel=- user=333 result=ok",
  );
});

test("失敗時はエラーの要点が末尾に付く", () => {
  const line = formatExecutionLog(
    {
      cmd: "topic-set",
      route: "slash",
      guildId: "111",
      channelId: "222",
      userId: "333",
      ok: false,
      error: new Error("boom"),
    },
    NOW,
  );
  assert.ok(line.endsWith('result=error error="Error: boom"'));
});

test("summarizeError: 改行と引用符を潰して1行化する", () => {
  assert.equal(summarizeError(new Error('a\nb "c"')), "Error: a b 'c'");
  assert.equal(summarizeError("文字列エラー"), "文字列エラー");
});

test("summarizeError: 長すぎるエラーは100文字＋省略記号に切り詰める", () => {
  const summary = summarizeError(new Error("x".repeat(200)));
  assert.equal(summary.length, 101);
  assert.ok(summary.endsWith("…"));
});
