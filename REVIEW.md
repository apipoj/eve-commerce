# Review and Ship Rules

Arty's ship rule, effective 10 Dec 2026. Every pull request in this repo follows it.

## 1. Fast path is the default

Open a direct PR. Run the repo's verify checks and paste the result in the PR description. One independent code review; review-fix loops are capped at 4 rounds followed by 1 Opus triage. Every commit carries a `Verified:` trailer.

Verify checks for this repo:

- `pnpm typecheck`
- `pnpm test`
- UI PRs: before and after screenshots from the running app of each changed screen, at desktop and mobile sizes.
- `bash .agents/skills/verify-eve-commerce/bin/verify-eve-commerce`: one cold-start command that runs typecheck, the full test suite on a disposable database, a production build and the real HTTP entry points (storefront, catalog API, cart, checkout and demo payment, owner admin boundary, chat backend, crawler files). See `.agents/skills/verify-eve-commerce/SKILL.md`.
- Changes to checkout, payment links, orders or owner approvals: `bash .agents/skills/verify-eve-commerce-invariants/bin/verify-eve-commerce-invariants` (exhaustive bounded model check with source fingerprints). See `.agents/skills/verify-eve-commerce-invariants/SKILL.md`.

When a PR changes code a verify skill covers, update the skill in the same PR.

## 2. `no-mistakes` is required for high-risk changes only

High-risk means: auth, money or payments, database migrations, framework or dependency upgrades, and deploy tooling.

- Primary high-risk reviewer: Codex `gpt-6.2-sol` (effort `high`).
- Fallback: Claude `sonnet-5-5` (effort `high`), used strictly when the primary hits provider, quota or timeout errors.
- If a high-risk change touches a screen, run Gemini Neon (`antigravity`, `gemini-4-neon`) as a separate second review worker on the same PR head and paste its verdict in the PR. Neon is never the sole reviewer.
- Routine fast-path PRs keep one review.

## 3. Proof on every PR (mandatory before asking to merge)

- Any PR changing anything a user sees (UI/screens) must include real screenshots from the running app of each changed screen, before and after, at desktop and mobile sizes.
- Any backend-only PR must include the real API calls it affects, with request and response captured from a running server; redact all secrets and tokens.
- Docs/tests/CI/internal-script-only PRs include the verification command output proving clean syntax, diff, and checks.
- Put the same proof on the tracking Orca item when requesting merge. No proof means the PR is not verified and not ready to merge.

## 4. Approval gates and narrow auto-merge

Standing narrow auto-merge (no owner GO needed). All of these must hold:

1. The PR changes ONLY docs, tests, CI config, `REVIEW.md`/ship docs/PR templates, or internal scripts not part of the running app.
2. It touches ZERO app code users run, backend, database/migrations, auth, money, production config/env, or dependencies/lockfiles.
3. CI is green, verify passed, one review passed, and proof is in the PR.
   A repo with no CI can still use the standing narrow auto-merge rule (docs, tests, CI config, `REVIEW.md`/ship docs/PR templates, or internal scripts not part of the running app), if the PR has the real output of the repo's test and lint runs (command, exit code, summary) pasted in it at the exact head being merged. Everything else in the rule is unchanged.
4. The exact verified head is merged.
5. The PR link and a one-line summary are logged on the tracking Orca item for the morning update.

Owner GO is required every time: for EVERY merge outside the standing narrow auto-merge rule above, including all app, screen, backend, and high-risk merges, and for every deploy and publish. Merging is not deploying.

Published PR rule: never rebase or force-push a published PR; push fast-forward follow-up commits instead.
