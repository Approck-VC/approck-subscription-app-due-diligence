# Subscription App Due Diligence instructions

This repository is public Markdown. Do not add application, CRM, or backend code or runtime configuration here. Those live in separate repositories. Never add seller or buyer data, credentials, production exports, or transaction evidence.

## Content

- Keep revenue, store proceeds, profit, MRR, valuation inputs, and forecasts separate. Never present forecasts or examples as verified financial facts.
- Support app-store requirement changes with current official Apple or Google documentation links.
- Owner decision 2026-10-20: keep the `knowledge/transfer-process.md` wording. Account purchase is preferred, Apple App Transfer is the alternative, as on approck.com and in the investor presentation. Do not rewrite, soften, or remove it without owner approval, even for the documentation rule.
- Keep the existing checklist structure and the Creative Commons Attribution 4.0 license. Keep new prose concise and actionable.

## Git

- Check branch, remote, and working tree before editing. Keep unrelated changes.
- Run `node scripts/check-docs.mjs` and `git diff --check` for Markdown changes. Heading anchors are not checked automatically: verify them by hand.
- Before merging or closing a PR, re-read its current head and diff. Earlier reviews can be out of date.
- Keep commits and pushes separate from other repositories. Push and merge only as the current task authorizes.
