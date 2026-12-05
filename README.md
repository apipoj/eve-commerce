# Eve Commerce

![Eve Commerce English storefront: a header with search, cart, and chat links, a hero that reads "30 everyday home goods. Browse the shelves or shop by chat.", department chips, and a product grid with Thai baht prices](docs/images/storefront-en.webp)

A Thai and English general-goods store with a shopping agent, built with [eve](https://eve.dev) for the [eve Builder Challenge](https://eve.dev/challenge). The catalog is 30 fake household products priced in Thai baht. Buyers can shop the web storefront on their own, or ask the chat agent to search, compare, and order for them. Payments are mock only: placing an order produces a signed, expiring demo payment link, and there are no card fields anywhere.

**Live demo (English)**

- Storefront: <https://eve-commerce-gamma.vercel.app/en/shop>
- Shopping agent chat: <https://eve-commerce-gamma.vercel.app/en/chat>

Thai is the default language at the plain URLs (`/shop`, `/cart`, `/chat`); English pages live under `/en`. The TH/EN switch in the header moves between the two and remembers the choice for a year.

This repository is private. Do not make it public, deploy it, or post about it without a direct GO from Apipoj Piasak. Even after a clean full-history gitleaks scan, going public needs that GO. Reviewing the live demo is read-only and welcome; publication and challenge submissions stay with the owner.

## Try the buyer flow

All of this works on the live demo with a fresh guest session, no sign-up.

1. Browse the [storefront](https://eve-commerce-gamma.vercel.app/en/shop). Thirty fake products sit in eight departments, all priced in THB, with search and a cart in the header.
2. Open the [chat](https://eve-commerce-gamma.vercel.app/en/chat) and try a suggested prompt such as "Compare the bath towel and the bed sheet." The agent searches the same catalog and answers with prices, stock, and the practical differences.

   ![Eve Commerce English Web Chat with suggested starter prompts: ask about a product, compare two products, add to the cart, and place a demo order](docs/images/chat-en.webp)

3. Add a product to the cart from a product page, or just ask the agent. The chat and the storefront share one guest cart.
4. Open the cart, enter a shipping address, and place the order. Stock is reserved and the order returns a signed payment link at `/pay/<token>`.
5. On the payment page, review the line items and press "Pay (demo)". That button is the only way an order gets marked paid, and the page has no card fields.
6. Ask the chat for the latest order status. It reads back the amount and the paid state of the same order.

## Owner workflow

The owner runs the store from `/admin`. Sign-in uses a Better Auth session with a database-only owner role, separate from shopper sign-in. The fixed demo owner account appears only when `DEMO_OWNER_ENABLED=true`, and production also requires a `DEMO_OWNER_ACCESS_CODE` of at least 12 characters. Those credentials are private; request demo access from the owner.

The dashboard shows Bangkok-day sales, order statuses, low stock, top products, and recent changes. The owner assistant handles price, stock, copy, fulfil/cancel, and discount changes. Before every write it reads the current values, shows the before and after, and asks for approval. Approvals are bound to the values shown, so a stale approval is rejected. Each accepted change lands in an audited transaction. Discounts stay active until the owner ends them, and the assistant cannot mark orders paid.

## Template provenance and license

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

pnpm install
git config core.hooksPath .githooks
pnpm db:up
pnpm db:migrate
pnpm db:seed
pnpm test
pnpm typecheck
pnpm dev
```

Then open [http://127.0.0.1:3000/shop](http://127.0.0.1:3000/shop). `pnpm db:migrate` applies every migration, including `0003_owner_admin` (owner dashboard) and `0004_english_copy` (English product copy); see [deployment notes](docs/deployment.md) for the production order.

Optional configuration, all documented in [.env.example](.env.example):

- `ANTHROPIC_API_KEY` enables live Web Chat turns with Claude Sonnet 5.5, called directly. `AI_GATEWAY_API_KEY` (or Vercel AI Gateway OIDC on a Vercel deployment) is the fallback. Typecheck, tests, and the `/chat` UI shell work without any model key. Use a dedicated key for this project; do not reuse one already serving other work on this machine.
- `PAYMENT_LINK_SECRET` signs payment links (32+ characters). Local development falls back to a documented default when it is unset, and tests always generate their own secret.
- `EVEY_LOCAL_PHONE_AUTH=1` allows loopback-only development sign-in without a text message. Never enable it when the dev server is tunneled or exposed.
- `DEMO_OWNER_ENABLED` and `DEMO_OWNER_ACCESS_CODE` control owner sign-in, as described above.
- Leave the Agentcard, Linq, Kernel, and Blob keys unset. Those integrations are deferred.

Live Web Chat turns and `pnpm dev:agent` read the model keys from `.env.local`. Live-LLM evals run when a live provider is configured; cases that call `t.judge()` still need Gateway.

## Scripts

| Script | Purpose |
| --- | --- |
| `pnpm db:up` / `pnpm db:down` | Start or stop local Postgres |
| `pnpm db:migrate` | Apply Drizzle migrations |
| `pnpm db:seed` | Seed the 30 fake general-goods products |
| `pnpm db:restore-demo` | Reset demo products and end their campaigns locally; accepts loopback Postgres only, never run it on Neon |
| `pnpm test` | Unit tests for catalog, cart, orders, payment links, chat, i18n, auth, admin, storefront, watches, and eval ablation (no live model calls) |
| `pnpm typecheck` | `next typegen` and `tsc` |
| `pnpm gitleaks` | Full-history secret scan |

Do not run `pnpm deploy` without a direct GO from the owner. This repo auto-deploys main and requires a separate owner GO for releases.

## English storefront

English pages live under `/en` (`/en/shop`, `/en/shop/{id}`, `/en/shop/about`, `/en/cart`, `/en/pay/{token}`, `/en/chat`), and `/en` opens `/en/shop`. The header switch posts to `/lang`, which saves the `eve_lang` cookie for a year and returns to the same page, query and token included, in the other language.

A Thai storefront page load moves to its `/en` twin (307, `Vary: Accept-Language, Cookie`) when the saved choice is English, or when there is no saved choice and the browser's top language is not Thai. An `/en` link always opens in English. Detection skips prefetches, crawlers and agents, requests without `Accept-Language`, `/api/catalog`, `/llms.txt`, `/admin` and `/eve`. The shopper chat replies in the language of the page on every turn. `/admin` keeps one URL and follows the cookie, then `Accept-Language`.

Pages carry `hreflang` for th, en and x-default (the Thai URL), the sitemap lists 80 entries with alternates, and `/api/catalog` has `urlEn` and `categoryNameEn`. Indexing stays off unless `INDEXABLE` is set.

## Payments and chat internals

- Cart and `create-order` reserve stock and return a payment URL signed with HMAC using `PAYMENT_LINK_SECRET`.
- Only the demo button on `/pay/<token>` marks an order paid. There are no card fields.
- Web Chat at `/chat` uses `useEveAgent` from `eve/react` with [`@ui-sdk/react`](https://github.com/vercel-labs/ui) components. The same `eve_commerce_guest` cookie identifies the shopper on the storefront and in chat (guest-demo authenticator, demo tenant).
- Storefront tools stay separate from owner tools, so a shopper conversation can never touch admin operations.

## What is deferred

- LINE and iMessage/Linq
- Agentcard (sandbox or otherwise)
- Kernel browser research
- Public repository, deploy, and any X post
