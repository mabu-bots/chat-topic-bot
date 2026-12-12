import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import { commandData } from "../src/discord/commands.js";

// Fixture extracted from the original implementation (command definitions +
// Japanese user-facing string catalog). Paths are relative to the compiled
// test location (dist/tests/), i.e. the repository root is two levels up.
const root = new URL("../../", import.meta.url).pathname;
const fixture = JSON.parse(
  readFileSync(join(root, "tests/fixtures/parity.json"), "utf8"),
) as { commandData: unknown; strings: string[] };

function readSources(dir: string): string {
  let out = "";
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) out += readSources(p);
    else if (name.endsWith(".ts")) out += readFileSync(p, "utf8");
  }
  return out;
}

test("parity: コマンド定義が従来実装と完全一致する", () => {
  assert.deepEqual(
    JSON.parse(JSON.stringify(commandData)),
    fixture.commandData,
  );
});

test("parity: 日本語ユーザー向け文字列がすべて現行ソースに存在する", () => {
  const sources = readSources(join(root, "src"));
  const missing = fixture.strings.filter(
    (s) =>
      !sources.includes(s) && !sources.includes(JSON.stringify(s).slice(1, -1)),
  );
  assert.deepEqual(missing, []);
});
