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
| Payments | Agentcard approval links | Signed expiring mock payment links at `/pay/<token>`; only the demo button marks an order paid |
| Channel | iMessage via Linq | Web Chat at `/chat` with guest/demo-tenant auth is the main channel. LINE and iMessage come later |
| UI | Setup app already uses [UI SDK](https://github.com/vercel-labs/ui) (`@ui-sdk/react`) | Same library for storefront, catalog, mock pay, and the `/chat` shell |
| Search | Merchant URL / USD watches | Thai and English catalog search with `pg_trgm` and `ILIKE` |
| Secrets | Deploy button and marketplace integrations | `.env.example` has key names only; gitleaks hook and CI scan the full history |
| Models | AI Gateway / `eve dev` | Direct Claude Sonnet 5.5 via `ANTHROPIC_API_KEY`, with `AI_GATEWAY_API_KEY` / Vercel AI Gateway OIDC as a fallback; typecheck, tests, and the `/chat` UI work without a model key |

## Local development

Requires Node.js 24, pnpm 12 (see `packageManager` in `package.json`), and Docker Compose (Postgres 17 on `127.0.0.1:54329`). If Docker is unavailable, a local Postgres 17 instance works with the same database name; point `DATABASE_URL` at that port.

```sh
cp .env.example .env.local
# Set DATABASE_URL and DATABASE_URL_UNPOOLED to:
# postgres://postgres:postgres@127.0.0.1:54329/eve_commerce
# Leave Agentcard, Linq, Kernel, and Blob keys unset.
# For live Web Chat, set a Captain-approved ANTHROPIC_API_KEY for direct Claude Sonnet 5.5.
# AI_GATEWAY_API_KEY / Vercel AI Gateway OIDC is the optional fallback.
# Leave both model keys unset for typecheck, tests, and the /chat shell.
# Do not reuse a model or gateway key already on this machine.
# PAYMENT_LINK_SECRET is optional in local development (a documented default is used).
# Tests generate their own payment-link secret and must not read this value.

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

Live Web Chat turns and `pnpm dev:agent` prefer `ANTHROPIC_API_KEY` in `.env.local` for direct Claude Sonnet 5.5. Captain approved the Anthropic path. The fallback is `AI_GATEWAY_API_KEY` or a Vercel deployment with AI Gateway OIDC. Use a Captain-approved key, and do not reuse a model or gateway key already on this machine. Typecheck, tests, and the `/chat` shell work without a key. Live-LLM evals can run when a live provider is configured; cases that call `t.judge()` still need Gateway.

## English storefront

Thai is the default at the plain URLs (`/shop`, `/cart`, `/chat`). English lives under
`/en` (`/en/shop`, `/en/shop/{id}`, `/en/shop/about`, `/en/cart`, `/en/pay/{token}`,
`/en/chat`), and `/en` opens `/en/shop`. The header TH/EN switch posts to `/lang`,
which saves the `eve_lang` cookie for a year and returns to the same page, query and
token in the other language.

A Thai storefront page load moves to its `/en` twin (307, `Vary: Accept-Language, Cookie`)
when the saved choice is English, or when there is no saved choice and the browser's top
language is not Thai. An `/en` link always opens in English. Detection skips prefetches,
crawlers and agents, requests without `Accept-Language`, `/api/catalog`, `/llms.txt`,
`/admin` and `/eve`. The shopper chat replies in the language of the page on every turn.
`/admin` keeps one URL and follows the cookie, then `Accept-Language`. Pages carry
`hreflang` th, en and x-default (the Thai URL), the sitemap lists 80 entries with
alternates, and `/api/catalog` has `urlEn` and `categoryNameEn`. Indexing stays off
unless `INDEXABLE` is set. Run migration `0004_english_copy` before the next deploy so
the English product copy matches `seed-data.ts` (see `docs/deployment.md`).

## Owner agent

Open `/admin` directly. Owner access uses a Better Auth session and a database-only
role, independently of shopper phone sign-in. `/admin/sign-in` offers the fixed
demo owner account when `DEMO_OWNER_ENABLED=true`. Production also requires a
`DEMO_OWNER_ACCESS_CODE` of at least 12 characters. Set values outside Git.

The dashboard shows Bangkok-day sales, order statuses, low stock, top products
and recent changes. The owner assistant answers in the admin language (the header switch) and reads current values before
every write and asks for approval each time. Stale approvals are rejected. Price,
stock, copy, fulfil/cancel and discount changes are audited transactionally.
Discounts stay active until the owner ends them. Payments remain mock-only and
the owner assistant cannot mark orders paid. Shopper tools stay separate.

Apply `0003_owner_admin.sql` before trying the owner experience. See
[deployment notes](docs/deployment.md#owner-admin-migration-0003) for the migration
ledger and environment variables. For local recording resets,
`pnpm db:restore-demo` updates existing seed products and ends their campaigns
without deleting products, orders or audit history. It accepts loopback Postgres
only. Never run `pnpm db:seed` on Neon.

## Scripts

| Script | Purpose |
| --- | --- |
| `pnpm db:up` / `pnpm db:down` | Start or stop local Postgres |
| `pnpm db:migrate` | Apply Drizzle migrations |
| `pnpm db:seed` | Seed about 30 fake general-goods products |
| `pnpm test` | Unit, catalog, cart, stock, order, and payment-link tests (no live model calls) |
| `pnpm typecheck` | `next typegen` and `tsc` |
| `pnpm gitleaks` | Full-history secret scan |

Do not run `pnpm deploy` without Captain's GO.

## UI SDK

Storefront and setup UI use [`@ui-sdk/react`](https://www.npmjs.com/package/@ui-sdk/react) from [vercel-labs/ui](https://github.com/vercel-labs/ui). Install is `pnpm add @ui-sdk/core @ui-sdk/react`. This Next.js app uses the React package, not the vendored `@ui-sdk/web` browser build that the Spark Stand site used.

## Payments and Web Chat

- Cart and `create-order` reserve stock and return a signed payment URL. The HMAC secret is `PAYMENT_LINK_SECRET` (32+ characters). Local development can use the documented default; tests must generate their own secret.
- Open `/pay/<token>` to review a demo order. Only the demo button on that page marks an order paid. There are no card fields.
- Web Chat at `/chat` uses `useEveAgent` from `eve/react` and `@ui-sdk/react`. The same `eve_commerce_guest` cookie identifies the shopper on the storefront and in chat (`guest-demo` authenticator, demo tenant).
- Set a Captain-approved `ANTHROPIC_API_KEY` in `.env.local` for direct Claude Sonnet 5.5. It takes priority over Gateway and the shopper's saved model, and settings shows the fixed active model. Alternatively, use `AI_GATEWAY_API_KEY` / Vercel AI Gateway OIDC, with the existing model selector. Do not copy a key already on this machine.

## What is deferred

- LINE and iMessage/Linq
- Agentcard (sandbox or otherwise)
- Kernel browser research
- Public repository, deploy, and any X post
