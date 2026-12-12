#!/usr/bin/env node
// Layer boundaries: only src/discord/ may import discord.js; domain imports
// no other layer; platform/config must not import the discord layer.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
const root = new URL("..", import.meta.url).pathname;
const files = [];
const walk = (dir) => {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p);
    else if (name.endsWith(".ts")) files.push(p);
  }
};
walk(join(root, "src"));
const violations = [];
for (const file of files) {
  const rel = relative(root, file);
  const layer = rel.split("/")[1];
  const text = readFileSync(file, "utf8");
  for (const m of text.matchAll(/from\s+"([^"]+)"/g)) {
    const spec = m[1];
    if (spec === "discord.js" && layer !== "discord") {
      violations.push(`${rel}: imports discord.js outside src/discord/`);
    }
    if (layer === "domain" && /(config|platform|discord)\//.test(spec)) {
      violations.push(`${rel}: domain imports ${spec}`);
    }
    if (
      (layer === "platform" || layer === "config") &&
      spec.includes("/discord/")
    ) {
      violations.push(`${rel}: ${layer} imports discord layer (${spec})`);
    }
  }
}
if (violations.length) {
  console.error("Boundary violations:\n" + violations.join("\n"));
  process.exit(1);
}
console.log(`check-boundaries: ok (${files.length} files)`);
