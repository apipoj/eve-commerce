# Eve Commerce

A Thai/English general-goods store and shopping agent built with [eve](https://eve.dev) for the [eve Builder Challenge](https://eve.dev/challenge).

This repository is **private**. Do not make it public, deploy it, or post about it without a direct GO from Apipoj Piasak. After a clean full-history gitleaks scan, going public still needs that GO.

## Based on the official template

Copied from the [Vercel eve Commerce Platform template](https://github.com/vercel/eve/tree/main/apps/templates/eve-commerce-platform-template) into a **new git history**. See [NOTICE](NOTICE) and [LICENSE](LICENSE) (MIT, Copyright (c) 2026 Vercel, Inc.).

The template assistant was named evey and shopped external merchants over iMessage with Agentcard. This project does not submit that template as-is.

## Changes from the template

| Area | Template | Eve Commerce |
| --- | --- | --- |
| Git history | Part of the vercel/eve monorepo | Fresh history in `apipoj/eve-commerce` |
| Agent name | evey | Shop |
| Catalog | No first-party catalog; Agentcard shops external merchants | Owned fake general-goods catalog (Thai and English, THB) |
| Payments | Agentcard approval links | Mock signed payment link only (no Agentcard, no live keys) |
| Channel | iMessage via Linq | Web Chat is the planned main channel; Day 1 ships a storefront and a mock pay page. LINE and iMessage come later |
| UI | Setup app already uses [UI SDK](https://github.com/vercel-labs/ui) (`@ui-sdk/react`) | Same library for storefront, catalog, and the mock pay page |
| Search | Merchant URL / USD watches | Thai and English catalog search with `pg_trgm` and `ILIKE` |
| Secrets | Deploy button and marketplace integrations | `.env.example` has key names only; gitleaks hook and CI scan the full history |
| Models | AI Gateway / `eve dev` | Day 1 builds and tests without a model key; live-LLM evals are stubbed or skipped |

## Local development

Requires Node.js 24, pnpm 12 (see `packageManager` in `package.json`), and Docker Compose (Postgres 17 on `127.0.0.1:54329`). If Docker is unavailable, a local Postgres 17 instance works with the same database name; point `DATABASE_URL` at that port.

```sh
cp .env.example .env.local
# Set DATABASE_URL and DATABASE_URL_UNPOOLED to:
# postgres://postgres:postgres@127.0.0.1:54329/eve_commerce
# Leave Agentcard, Linq, Kernel, Blob, and AI Gateway keys unset.

pnpm install
git config core.hooksPath .githooks
pnpm db:up
pnpm db:migrate
pnpm db:seed
pnpm test
pnpm typecheck
pnpm dev
```

Then open [http://127.0.0.1:3000/shop](http://127.0.0.1:3000/shop). Do not set `EVEY_LOCAL_PHONE_AUTH=1` if the dev server is tunneled or exposed.

`pnpm dev:agent` and live evals need an AI Gateway (or other model) key. Do not use a key already on the machine unless Captain has approved that specific key. Until then, skip live-LLM evals.

## Scripts

| Script | Purpose |
| --- | --- |
| `pnpm db:up` / `pnpm db:down` | Start or stop local Postgres |
| `pnpm db:migrate` | Apply Drizzle migrations |
| `pnpm db:seed` | Seed about 30 fake general-goods products |
| `pnpm test` | Unit and catalog tests (no live model calls) |
| `pnpm typecheck` | `next typegen` and `tsc` |
| `pnpm gitleaks` | Full-history secret scan |

Do not run `pnpm deploy` without Captain's GO.

## UI SDK

Storefront and setup UI use [`@ui-sdk/react`](https://www.npmjs.com/package/@ui-sdk/react) from [vercel-labs/ui](https://github.com/vercel-labs/ui). Install is `pnpm add @ui-sdk/core @ui-sdk/react`. This Next.js app uses the React package, not the vendored `@ui-sdk/web` browser build that the Spark Stand site used.

## What is deferred

- Web Chat as the main shopping channel (top of the 27-30 Nov plan)
- Cart, `create_order`, and signed mock payment links (the `/pay/demo` page is a UI stub)
- LINE and iMessage/Linq
- Agentcard (sandbox or otherwise)
- Kernel browser research
- Live-LLM evals, until Captain approves a model key
- Public repository, deploy, and any X post
