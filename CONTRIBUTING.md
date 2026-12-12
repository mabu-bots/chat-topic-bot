# Contributing

## Development

```bash
npm ci
npm run typecheck
npm test
npm run check
```

- Keep layer boundaries: only `src/discord/` may import discord.js.
  `scripts/check-boundaries.mjs` enforces this; `scripts/check-public.mjs`
  scans for secrets or personal infrastructure data.
- Preserve command definitions, user-facing strings, and the state file
  format; see `docs/parity.md`.
- Never commit `.env`, tokens, or real `data/` contents.
