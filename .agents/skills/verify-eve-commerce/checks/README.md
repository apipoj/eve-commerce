# verify-eve-commerce check map

Every check runs on each invocation of `bin/verify-eve-commerce`. Use this map to see what a change touches and which page to update. "Status at dcab28c" comes from the run pasted in the PR that added this skill; the current status is always the latest `results.tsv`, never this file.

| ID | Feature page | Criterion (short) | Kind | Status at dcab28c |
| --- | --- | --- | --- | --- |
| D00 | [teardown-and-doctor](teardown-and-doctor.md) | Prerequisites present, no env files, no running app or shared eve state | doctor | PASS |
| C01.1 | [cold-start-database](cold-start-database.md) | Disposable Postgres accepts SQL over TCP | live setup | PASS |
| C01.2 | [cold-start-database](cold-start-database.md) | All journal migrations applied, schema usable | live setup | PASS |
| C01.3 | [cold-start-database](cold-start-database.md) | Seed loads every catalog product, towel at 19900 | live setup | PASS |
| C02.1 | [static-and-suite](static-and-suite.md) | `pnpm typecheck` exit 0 | static | PASS |
| C02.2 | [static-and-suite](static-and-suite.md) | `pnpm test` on the disposable DB: fail 0, skipped 0 | executable tests | PASS |
| C03.1 | [build-and-boot](build-and-boot.md) | `pnpm build` (eve build + next build) exit 0 | build | PASS |
| C03.2 | [build-and-boot](build-and-boot.md) | Server ready: catalog reads DB, eve sidecar healthy | live integration | PASS |
| H01.1 to H01.6 | [storefront](storefront.md) | Root redirect, Thai/English shop, language redirect, product page data, 404 | behavioral | PASS |
| H02.1 to H02.4 | [catalog-api](catalog-api.md) | `/api/catalog` payload, headers, search, 400, category filter | behavioral | PASS |
| H03.1 to H03.10 | [checkout-and-payment](checkout-and-payment.md) | Add to cart, cart page, address refusal, order + stock + cart, pay page, pay, retry, tampered link, empty cart, 6 parallel Place order posts give one order | behavioral + DB side effects | PASS |
| H04.1 to H04.6 | [admin-boundary](admin-boundary.md) | `/admin` redirect, 401s, sign-in refusals, owner dashboard, role revocation 403 | behavioral + authz | PASS |
| H05.1, H05.2 | [chat](chat.md) | Chat shell renders, agent backend healthy through Next | behavioral | PASS |
| H05.3 | [chat](chat.md) | Live model chat turn | behavioral | NOT_RUN (no model key by policy) |
| H06.1 to H06.3 | [crawler-files](crawler-files.md) | `/llms.txt`, `/robots.txt`, `/sitemap.xml` | behavioral | PASS |
| T01 | [teardown-and-doctor](teardown-and-doctor.md) | Owned process group, ports, container, eve state removed | cleanup | PASS |
| CTRL | [broken-variant-control](broken-variant-control.md) | Planted bugs B1 to B3 fail H04.6, H03.4, H02.3; baseline restored | failure control | PASS |

## Coverage by changed area

| You changed | Checks that exercise it |
| --- | --- |
| `migrations/`, `lib/db/`, `scripts/db-migrate.ts`, `scripts/seed-catalog.ts`, `lib/catalog/seed-data.ts` | C01.2, C01.3, and everything after them |
| `lib/**` logic, any `*.test.ts` | C02.1, C02.2 |
| `next.config.ts`, `package.json` scripts, `agent/`, eve version | C03.1, C03.2, H05.2 |
| `proxy.ts`, `lib/i18n/` | H01.1 to H01.3, H06 |
| `app/shop`, `app/en/shop`, `components/shop` | H01.4 to H01.6 |
| `app/api/catalog`, `lib/storefront/catalog-api.ts`, `lib/catalog/` | H02 |
| `app/cart`, `app/shop/actions.ts`, `app/pay`, `lib/commerce/` | H03 (and the formal skill `verify-eve-commerce-invariants`) |
| `app/admin`, `app/api/admin`, `lib/admin/authz.ts`, `lib/auth/` | H04 (and the formal skill for approval logic) |
| `app/chat`, `app/en/chat`, `components/shop/web-chat.tsx` | H05 |
| `app/llms.txt`, `app/robots.ts`, `app/sitemap.ts`, `lib/storefront/seo.ts`, `lib/environment/` | H06 |

## Known gaps

These are unmapped or unrun on purpose:

- **H05.3 live model turn.** Its state is `NOT_RUN`. A live turn needs a model key, which `.env.example` reserves for a Captain-approved key.
- **Shopper phone OTP sign-in.** Unmapped. It needs Linq or `EVEY_LOCAL_PHONE_AUTH` in development mode.
- **Owner chat approval cards.** Not driven over HTTP. The approval state machine is covered by `verify-eve-commerce-invariants` (formal, bounded).
- **Visual layout and screenshots.** Not covered. UI PRs still attach screenshots per REVIEW.md section 3.
- **Vercel-only behavior.** The OIDC gateway, Blob secrets, `build:vercel` and the platform proxy are unverified until a run on a Vercel deployment.
