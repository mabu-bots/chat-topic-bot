#!/usr/bin/env node
// Public-ready scan: secrets / personal infrastructure must not be committed.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
const root = new URL("..", import.meta.url).pathname;
const SKIP_DIRS = new Set(["node_modules", "dist", ".git", "data"]);
const PATTERNS = [
  [/[\w-]{24,}\.[\w-]{6}\.[\w-]{27,}/, "Discord token shape"],
  [/discord\.com\/api\/webhooks\//, "webhook URL"],
  [/\b\d{17,20}\b/, "snowflake-looking literal"],
  [/\b(?:10|192\.168|172\.(?:1[6-9]|2\d|3[01]))\.\d+\.\d+\b/, "private IP"],
  [/\.ts\.net\b/, "tailnet name"],
  [/まぶさば|minase/, "personal infrastructure name"],
];
const violations = [];
const walk = (dir) => {
  for (const name of readdirSync(dir)) {
    if (SKIP_DIRS.has(name)) continue;
    const p = join(dir, name);
    const rel = relative(root, p);
    if (rel.startsWith("tests/fixtures")) continue;
    if (statSync(p).isDirectory()) walk(p);
    else if (
      name !== "package-lock.json" &&
      rel !== "scripts/check-public.mjs"
    ) {
      const text = readFileSync(p, "utf8");
      for (const [re, label] of PATTERNS) {
        if (re.test(text)) violations.push(`${rel}: ${label}`);
      }
    }
  }
};
walk(root);
if (violations.length) {
  console.error("Public scan violations:\n" + violations.join("\n"));
  process.exit(1);
}
console.log("check-public: ok");
