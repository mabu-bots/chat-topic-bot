# Security Policy

## Reporting a vulnerability

Please report security issues privately to the repository owner instead of
opening a public issue. Do not include real bot tokens or personal data.

## Secrets

Tokens and credentials are supplied only via environment variables (`.env`,
git-ignored). Never commit `.env`, tokens, or `data/` state files. Scheduled
posting is disabled by default (`SCHEDULED_POSTS_ENABLED`) and must be
enabled explicitly.
