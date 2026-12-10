---
name: verify-eve-commerce
description: Verify apipoj/eve-commerce end to end from a cold start (disposable Postgres, migrations, seed, typecheck, full test suite, production build, real Next.js server) against the storefront, catalog API, cart/checkout/demo-payment, owner admin boundary, chat backend and crawler files. Use after any change to app/, lib/, agent/, migrations/, scripts/, proxy.ts, next.config.ts or dependencies, and before asking to merge.
---

# Verify eve-commerce

## Scope and authority

Covers four verification kinds for this repo:

- **Static**: `pnpm typecheck` (`next typegen` + `tsc --noEmit`).
- **Executable tests**: `pnpm test` (222 tests at `dcab28c`, 230 after apipoj/eve-commerce#7) against a disposable database, so the DB-backed suites in `lib/commerce/checkout.test.ts`, `lib/admin/store-ops.test.ts` and `lib/catalog/search.test.ts` run instead of skipping.
- **Task acceptance on real entry points**: HTTP requests to the production server (`pnpm build`, then `next start`), checking literal status codes, headers, rendered domain content, and the resulting database rows.
- **Failure detection**: a planted-bug control on a disposable copy (`bin/broken-variant-control`).

Acceptance sources: `README.md` ("Try the buyer flow", "Owner workflow", "English storefront", "Local development", "Scripts"), `REVIEW.md` section 1 verify checks, and the route code in `app/` cited on each check page.

Permitted effects: only local, disposable, owned state. The run uses a Docker container with a run label and tmpfs data, ephemeral loopback ports, and build outputs under `.next/`, `.output/` and `.eve/` in the target root (all gitignored). It never touches a shared database, the compose volume, port 54329, Vercel, Linq, Agentcard, Kernel or any model provider. Model and integration keys are unset for the run. Git, deploy and messaging stay outside this verifier.

## Prerequisites and doctor

Needs Docker with a running daemon, a Node that runs `.ts` files directly (22.18+ or 23.6+; the repo pins 24.x and other majors produce a warning), pnpm 12, git and curl. The runner's doctor phase checks these read-only, then:

- refuses to run if any `.env*` file other than `.env.example` exists in the root, since it could leak real keys or a shared `DATABASE_URL`;
- refuses if an eve server from this root is already running, or if `.eve/.workflow-data` already exists (the eve sidecar would share that local workflow state; eve 1.2.0 ignores `WORKFLOW_LOCAL_DATA_DIR` here);
- runs `pnpm install --frozen-lockfile --prefer-offline` when `node_modules` is missing (or always, with `--install`);
- pulls `postgres:17-alpine` if needed.

A doctor failure exits 2 with check `D00 FAIL` and the reason.

## Run

From the repository root:

```sh
bash .agents/skills/verify-eve-commerce/bin/verify-eve-commerce
# options: --root DIR  --evidence-dir DIR  --no-clean (keep .next/.output)  --install
```

What it does, in order:

1. Starts `vec-<run>` (`postgres:17-alpine`, tmpfs data dir, `127.0.0.1::5432`, label `verify-eve-commerce.run=<run>`). It waits until `select 1` succeeds over TCP, not just until the container reports healthy.
2. Runs `pnpm db:migrate` and `pnpm db:seed` on the empty database, then confirms readiness with SQL: migration count equals `migrations/postgres/meta/_journal.json`, the 7 commerce/admin tables, `auth_user.role` and the unique `owner_audit_log.interaction_id` index exist, and product count equals `catalogSeedProducts.length` with `cotton-bath-towel` at 19900 satang.
3. Runs `pnpm typecheck`, then `pnpm test` with `DATABASE_URL` pointing at the disposable database. It parses the `node --test` summary rather than trusting the exit code: `fail 0`, `skipped 0`, `cancelled 0`, `pass == tests`.
4. Picks two free loopback ports and exports `EVE_NEXT_PRODUCTION_PORT` before `pnpm build`, because the `/eve/*` rewrite target is fixed at build time. It also sets `BETTER_AUTH_URL=https://verify-eve-commerce.invalid`, because production refuses loopback origins. Random per-run `PAYMENT_LINK_SECRET`, `BETTER_AUTH_SECRET` and `DEMO_OWNER_ACCESS_CODE` are generated, with `DEMO_OWNER_ENABLED=true`. `.next` and `.output` are removed first unless `--no-clean` is passed.
5. Starts `node node_modules/next/dist/bin/next start --hostname 127.0.0.1` in its own process group. Ready means `/api/catalog?q=towel` returns 200 (the DB is reachable through the app) and `/eve/v1/health` reports `"status":"ready"` through Next.
6. Runs `bin/http-checks.mjs`. It drives server actions the way the browser does: addProductToCart over the RSC protocol, using the action ID from `.next/server/server-reference-manifest.json`, and the no-JS multipart forms for createOrderAction and Pay (demo). Side effects are read through `docker exec psql` on the owned container.
7. Tears down on success, failure or interrupt (EXIT trap): TERM then KILL to the server process group, checks both ports are closed, removes the container, and removes `.eve/.workflow-data` that the run created. This is recorded as `T01`.

Read `checks/README.md` to choose checks by changed area. The runner always runs all of them; a run takes about 35 s once caches are warm.

## Evidence

Default location: `${TMPDIR:-/tmp}/verify-eve-commerce/<UTC stamp>-<pid>/`. `--evidence-dir X` writes to `X/verify-eve-commerce/<run>/`. Evidence always lives outside the repository, so the worktree stays clean. This deviates from the SPK default `ai_context/work/verification/`, because that path is not gitignored here.

Files: `run.log` (full transcript), `results.tsv` (id, status, title, expected, observed), `install.log`, `migrate.log`, `seed.log`, `typecheck.log`, `test.log`, `build.log`, `server.log`. Payment tokens, session cookies, guest IDs and the owner access code are redacted from printed output. The summary records the root, the git revision, and `(dirty tree)` when there are uncommitted changes.

Statuses:

- `PASS`: the exact criterion was exercised and the observed value matched.
- `FAIL`: a reproduced violation.
- `NOT_RUN`: not executed, with the blocker named. Today only H05.3 (a live model chat turn) is `NOT_RUN`, because no model key is allowed by policy.
- `NOT_APPLICABLE` is not used.

Runner exit codes:

| Exit | Meaning |
| --- | --- |
| 0 | All recorded checks PASS (NOT_RUN allowed) and teardown clean |
| 1 | Any FAIL |
| 2 | Doctor blocked |
| 3 | Checks passed but teardown left state behind |

## Failure control

```sh
bash .agents/skills/verify-eve-commerce/bin/broken-variant-control
```

1. Copies the tree (`git ls-files -co --exclude-standard`) to a temp dir.
2. Plants three bugs in the copy only:
   - **B1** `app/api/admin/dashboard/route.ts` lets a 403 fall through.
   - **B2** `lib/commerce/checkout.ts` computes the order total without quantity.
   - **B3** `app/api/catalog/route.ts` answers an invalid query with 200.
3. Runs this worktree's unmodified runner with `--root <copy>`, and requires exit 1 with H04.6, H03.4 and H02.3 failing.
4. Deletes the copy and reruns the baseline on the real root, requiring exit 0.

At `dcab28c`, `pnpm test` alone does not catch B2. H03.4 and H04.5 do.

## Cleanup

The runner owns and removes only:

- its container (by run label);
- its server process group;
- its two ports;
- `.eve/.workflow-data` when the run created it;
- its scratch dir.

The control script also removes its temp copy. Build outputs in `.next/`, `.output/` and `.eve/builds` stay, as `pnpm build` would leave them. Evidence is never deleted.

## Completion and maintenance

A verified claim needs exit 0 from a run at the exact head being merged, pasted into the PR together with the control result when the verifier itself changed.

Update this skill in the same PR when any of these change:

- a route or copy asserted here (`app/shop`, `app/en/shop`, `app/cart`, `app/pay`, `app/admin`, `app/api/catalog`, `app/api/admin/dashboard`, `app/llms.txt`, `app/robots.ts`, `app/sitemap.ts`, `proxy.ts`);
- `lib/commerce/checkout.ts`, `lib/admin/authz.ts`, `lib/auth/demo-owner.ts`, `lib/environment/*`;
- migrations or the seed catalog;
- `package.json` scripts or the eve/Next major version.

Known gaps:

- A live model chat turn (H05.3) is not covered.
- Phone OTP sign-in for shoppers is not covered.
- The owner chat approval UI is not driven over HTTP. The formal skill `verify-eve-commerce-invariants` covers its state machine.
- Screens are verified by content, not by screenshots. UI PRs still need REVIEW.md screenshots.
- The recorded runs used Node 25.4.0, while `engines` pins 24.x. Behavior on Node 24 is unverified here.
- Proof runs on a local production build, not on Vercel. Vercel build steps (`pnpm build:vercel`, OIDC, Blob, the platform proxy) stay unverified until checked on a Vercel deployment.
