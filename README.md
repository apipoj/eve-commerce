# Eve Commerce

A Thai and English general-goods store with a shopping agent, built with [eve](https://eve.dev). The demo catalog holds 30 sample household products priced in Thai baht, checkout issues signed mock payment links, and no card fields exist anywhere.

**Live demo (English)**

- Storefront: <https://eve-commerce-gamma.vercel.app/en/shop>
- Shopping agent chat: <https://eve-commerce-gamma.vercel.app/en/chat>

![Eve Commerce English storefront: a header with search, cart, and chat links, and a hero that reads "30 everyday home goods. Browse the shelves or shop by chat." with links to the product grid and the shopping agent](docs/images/storefront-en.webp)

**Demo video**

[![Watch the Eve Commerce demo video on YouTube (2:42)](https://i.ytimg.com/vi/bHbXa9eWnbs/maxresdefault.jpg)](https://www.youtube.com/watch?v=bHbXa9eWnbs)

[Watch the 2:42 demo on YouTube](https://www.youtube.com/watch?v=bHbXa9eWnbs)

Review, proof, and shipping rules: [REVIEW.md](REVIEW.md).

## Try the buyer flow

Everything below works on the live demo in a fresh guest session, with no sign-up.

1. Browse the [storefront](https://eve-commerce-gamma.vercel.app/en/shop). Sample products sit in eight departments, all priced in THB, with search and a cart in the header.
2. Open the [chat](https://eve-commerce-gamma.vercel.app/en/chat) and ask something like "Compare the bath towel and the bed sheet." The agent searches the demo catalog and answers with prices, stock, and the practical differences.

   ![Eve Commerce English Web Chat: the shopper asks to compare the bath towel and the bed sheet, and the assistant replies with prices, stock, a short recommendation, and product cards for both items](docs/images/chat-en.webp)

3. Add a product to the cart from a product page, or ask the agent. The chat and the storefront share one guest cart.
4. Open the cart, enter fictitious shipping details, and place the order. Stock is reserved and the order returns a signed, expiring payment link at `/pay/<token>`.
5. On the payment page, review the line items and press "Pay (demo)". That button is the only way an order gets marked paid, and the page has no card fields.
6. Ask the chat for the latest order status. It reads back the amount and the paid state of the same order.

The chat runs on `useEveAgent` from `eve/react` with [`@ui-sdk/react`](https://github.com/vercel-labs/ui) components, and it replies in the language of the page.

## Owner workflow

The owner runs the store from `/admin`. Sign-in uses a Better Auth session with a database-only owner role, separate from shopper sign-in. The demo owner account appears only when `DEMO_OWNER_ENABLED=true`, and production additionally requires a `DEMO_OWNER_ACCESS_CODE` of at least 12 characters. Owner credentials stay private.

The dashboard shows Bangkok-day sales, order statuses, low stock, top products, and recent changes. The owner assistant handles price, stock, copy, fulfil/cancel, and discount changes. Before every write it reads the current values, shows the before and after, and asks for approval. Approvals are bound to the values shown, so a stale approval is rejected, and every accepted change lands in an audited transaction. Discounts stay active until the owner ends them, and the assistant cannot mark orders paid.

## Template provenance and license

Copied from the [Vercel eve Commerce Platform template](https://github.com/vercel/eve/tree/main/apps/templates/eve-commerce-platform-template) into a **new git history**. See [NOTICE](NOTICE) and [LICENSE](LICENSE) (MIT, Copyright (c) 2026 Vercel, Inc.).

## Changes from the template

| Area | Template | Eve Commerce |
| --- | --- | --- |
| Git history | Part of the vercel/eve monorepo | Fresh history in `apipoj/eve-commerce` |
| Agent name | evey | Shop |
| Catalog | No first-party catalog; Agentcard shops external merchants | Owned sample general-goods catalog (Thai and English, THB) |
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

Then open [http://127.0.0.1:3000/shop](http://127.0.0.1:3000/shop). `pnpm db:migrate` applies every migration, including `0003_owner_admin` (owner dashboard) and `0004_english_copy` (English product copy); [deployment notes](docs/deployment.md) cover the production order.

Optional configuration, all documented in [.env.example](.env.example):

- `ANTHROPIC_API_KEY` enables live Web Chat turns with Claude Sonnet 5.5, called directly; `AI_GATEWAY_API_KEY` (or Vercel AI Gateway OIDC on a Vercel deployment) is the fallback. `pnpm dev:agent`, typecheck, tests, and the `/chat` UI shell work without any model key.
- `PAYMENT_LINK_SECRET` signs payment links (32+ characters). Local development falls back to a documented default when it is unset, and tests always generate their own.
- `EVEY_LOCAL_PHONE_AUTH=1` allows loopback-only development sign-in without a text message. Never enable it when the dev server is tunneled or exposed.
- `DEMO_OWNER_ENABLED` and `DEMO_OWNER_ACCESS_CODE` control owner sign-in, as described above.
- Leave the Agentcard, Linq, Kernel, and Blob keys unset. Those integrations are deferred.

## Scripts

| Script | Purpose |
| --- | --- |
| `pnpm db:up` / `pnpm db:down` | Start or stop local Postgres |
| `pnpm db:migrate` | Apply Drizzle migrations |
| `pnpm db:seed` | Seed the 30 sample products |
| `pnpm db:restore-demo` | Reset demo products and end their campaigns locally; accepts loopback Postgres only |
| `pnpm test` | Unit tests for catalog, cart, orders, payment links, chat, i18n, auth, admin, storefront, watches, and eval ablation (no live model calls) |
| `pnpm typecheck` | `next typegen` and `tsc` |
| `pnpm gitleaks` | Full-history secret scan |

## English storefront

Thai is the default at `/shop`, `/cart`, and `/chat`; English pages live under `/en` (`/en/shop`, `/en/shop/{id}`, `/en/shop/about`, `/en/cart`, `/en/pay/{token}`, `/en/chat`), and `/en` opens `/en/shop`. The header switch posts to `/lang`, which saves the `eve_lang` cookie for a year and returns to the same page, query and token included, in the other language.

A Thai page load moves to its `/en` twin (307, `Vary: Accept-Language, Cookie`) when the saved choice is English, or when there is no saved choice and the browser's top language is not Thai. Detection skips prefetches, crawlers, `/api/catalog`, `/llms.txt`, `/admin` and `/eve`; `/admin` follows the cookie, then `Accept-Language`. Pages carry `hreflang` for th, en and x-default, the sitemap lists 80 entries with alternates, and `/api/catalog` has `urlEn` and `categoryNameEn`. Indexing stays off unless `INDEXABLE` is set.

## What is deferred

- LINE and iMessage/Linq
- Agentcard (sandbox or otherwise)
- Kernel browser research
