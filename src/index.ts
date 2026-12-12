// Composition root only: all wiring lives in src/discord/app.ts.
import { main } from "./discord/app.js";

main().catch((err: unknown) => {
  console.error(err instanceof Error ? err.message : String(err));
  process.exitCode = 1;
});
