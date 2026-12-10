# Deployment and release checklist

## Supported production setup

The template is designed for a Vercel project with Vercel Connect (Linq), a
PostgreSQL database, and private Vercel Blob. Agentcard enables purchases; Kernel
is optional and enables read-only research and static previews of public pages. The five-minute shopping
watch schedule requires a Vercel Pro team.

- Expose [Vercel system environment variables](https://vercel.com/docs/environment-variables/system-environment-variables)
  so the app can discover its deployment hosts. Better Auth trusts only the
  exact deployment hosts and the host in `BETTER_AUTH_URL`, if configured.
  Set `BETTER_AUTH_URL` to the canonical HTTPS origin for a custom domain.
- Connect a dedicated Linq line through Vercel Connect. Use `/eve/v1/linq` for
  its trigger. Only verified shoppers can start an agent conversation, and
  only in a direct chat. Linq sandbox lines may require the shopper to text
  first; the sign-in page explains this when it happens.
- Keep Agentcard credentials and the purchase webhook signing secret in Vercel
  environment variables. Start with sandbox credentials. Configure the
  purchase update URL as `https://<host>/agentcard/webhooks`.
- Use separate preview resources: database, private Blob, Linq line or disabled
  connector, and sandbox Agentcard credentials. Never point a preview at the
  production database or Blob store. See [Database setup](../migrations/README.md)
  for migration timing.

`pnpm build` builds both eve and Next.js for a standalone production smoke
test. Set explicit `BETTER_AUTH_URL`, `BETTER_AUTH_SECRET`, and database URLs
outside Vercel, run `pnpm db:migrate`, then `pnpm build` and
`pnpm start --hostname 127.0.0.1`.
This does not replace Vercel Connect for the template’s production iMessage
flow. Use `EVEY_LOCAL_PHONE_AUTH=1 pnpm dev` only for loopback development.

## Before sharing

1. Confirm the published repo is accessible to the intended audience. If sharing
   a new public copy or fork, update `repository-url` and `envLink` in the README’s
   Deploy button and the GitHub link in the sidebar. The button cannot grant access
   to an internal repository.
2. Deploy from a clean clone. Confirm migrations succeed, sign-in sends an OTP,
   and the agent answers a direct message. Test iMessage with two different
   verified numbers and check that neither can see the other’s details or chat
   history. Try the first-text flow if the line is in sandbox mode.
3. Run a sandbox purchase through approval and verify the signed order update
   reaches only the originating shopper. Check that a watch alert arrives on the
   expected line. If enabling Kernel, try a browser task and verify that private
   images can only be accessed by their owner.
4. Set provider usage limits and alerting before inviting shoppers. Explain how
   saved details can be shared with the model for requested tasks and set a policy
   for data retention, account recovery, phone-number recycling, and removal.

## Model provider (direct Anthropic first)

When `ANTHROPIC_API_KEY` is set, every live turn (the main agent, the owner chat
and the browser subagent) calls Anthropic directly through `eve/models/anthropic`
(the AI SDK Anthropic provider) with the Claude API model id `claude-sonnet-5-5`
(Claude Sonnet 5.5). AI Gateway is not called, so a Gateway account that still
needs customer verification (`403 customer_verification_required`) does not
block chat. When the key is unset, turns fall back to AI Gateway
(`AI_GATEWAY_API_KEY` or Vercel OIDC) and the shopper's saved Gateway model.

- `ANTHROPIC_API_KEY` is optional in `lib/environment/env.ts`. Set it for Preview
  and Production in Vercel as a Sensitive variable, through Captain's secret card
  only. Never paste it in chat, logs or the repo.
- After setting it, redeploy (env changes apply to new deployments only), then
  send one message in `/chat`: a reply means the direct path works.

## Judged Vercel deploy (DevOps, after Captain's GO only)

Canonical, sitemap, robots, JSON-LD and `llms.txt` URLs use `BETTER_AUTH_URL`, and fall back to `VERCEL_PROJECT_PRODUCTION_URL` when that is unset. A production build never emits `localhost` or `127.0.0.1`.

`/api/catalog` and `/llms.txt` must stay reachable on the judged URL so shopping agents can read the catalog. Deployment Protection must be off for that production deploy. DevOps does this only after Captain's GO. Do not change live Vercel env or protection settings before then.

## Owner admin migration 0003

ใช้ 0003 กับฐานข้อมูลก่อนปล่อยโค้ดนี้ไปถึงฐานข้อมูลนั้น / **apply 0003 to the database BEFORE any deploy of this code reaches it**.
This applies to preview, production and self-hosted deployments. Every product
query now reads `compare_at_thb_satang` and `updated_at`, so deploying first breaks
the storefront and catalog even when owner admin is disabled.

DevOps applies this after review and deployment approval. The implementation
agent must only migrate local Postgres. Do not run `pnpm db:generate` for 0003:
the old snapshot does not describe all existing tables.

`0003_owner_admin.sql` is hand-written, additive and safe to apply again. It adds
`auth_user.role` (default shopper), product update time and compare-at price,
order fulfil/cancel timestamps, the audit log, discount campaigns and a DB-backed
demo sign-in rate limit. The application keeps role out of Better Auth
`additionalFields`; role checks fail closed if the migration is missing.

Before any production build, inspect the ledger and the actual schema. Earlier
catalog/commerce migrations may have been applied by hand without ledger rows.
The 0001 journal timestamp predates 0000, so do not infer that the catalog exists
just from the latest timestamp. Confirm 0000 through 0002 are fully applied;
apply missing SQL first. Never record a migration that has not been applied.
Never run `pnpm db:seed` on Neon: it deletes products.

```sql
CREATE SCHEMA IF NOT EXISTS drizzle;
CREATE TABLE IF NOT EXISTS drizzle.__drizzle_migrations (
  id serial PRIMARY KEY,
  hash text NOT NULL,
  created_at bigint
);
SELECT id, hash, created_at
FROM drizzle.__drizzle_migrations
ORDER BY created_at, id;
```

For a hand-applied upgrade, start a transaction, execute the complete contents of
`migrations/postgres/0003_owner_admin.sql` and then the complete contents of
`migrations/postgres/0004_english_copy.sql`, then run the following exact ledger
repair in the same transaction and commit. It inserts missing entries for 0000
to 0004, so both files must have run before it. If you leave 0004 out, delete its
VALUES row (the last one) from the repair too. Hashes are SHA-256 of the exact migration file bytes; `created_at` is the
journal `when`, not the execution time. If an existing row at one of these
timestamps has a different hash, investigate before continuing.

```sql
INSERT INTO drizzle.__drizzle_migrations (hash, created_at)
SELECT expected.hash, expected.created_at
FROM (VALUES
  ('688efb980644e3e13d5a1752ad5aee9a208be6c26fb8aa0d86d4508ce4f2ccb4', 1795115801399::bigint),
  ('51615f2b87040020e2d99e3961dbe43fd1d830dd146b7afdd8ff6f3a523e59dc', 1764023400000::bigint),
  ('c03678e9efd8cec5b535fa0acf7c52411d01f6bfd430198e4ec8991ddb0ec493', 1795562425430::bigint),
  ('b25761e2226f95c1125b611058a8c0cf797b718d1c62fe59cde2fb396d596328', 1796358000000::bigint),
  ('d20a6908d37dbe806b241e4b2f53a22526909b6b407b0223db32db20a5803091', 1796444400000::bigint)
) AS expected(hash, created_at)
WHERE NOT EXISTS (
  SELECT 1 FROM drizzle.__drizzle_migrations AS existing
  WHERE existing.created_at = expected.created_at
);
```

Verify the five hash/timestamp pairs with the SELECT above. Alternatively,
repair only the already-applied 0000 through 0002 entries (use the first three
VALUES rows), then run the approved migration step to apply 0003 and 0004 and record their
ledger rows before deploying this code. `pnpm db:migrate` uses `DATABASE_URL_UNPOOLED`; previews
skip migrations during builds. Never point a preview at the production DB.

## English product copy migration 0004

`0004_english_copy.sql` rewrites `products.name_en` and `products.description_en` for the
30 demo products so the English storefront under `/en` reads naturally. It is data only
and safe to apply again. Each statement matches the original seed text, so a name or
description the owner edited in the admin is left alone. Apply it, with its ledger row
above, before the next production deploy: production builds run `pnpm db:migrate`, and
until it is applied the English pages still work and show the older, plainer copy.
Never run `pnpm db:seed` on Neon to get this copy.

ตรวจหลังใช้ migration / After applying 0003, smoke check the updated app against
that database: **GET /api/catalog returns 200 with count 30**. Confirm both the
HTTP status and JSON `count` before promoting or sharing the deployment.

New server environment variables (leave unset to disable the demo entry point):

- `DEMO_OWNER_ENABLED`: exactly `true` enables `/api/auth/demo-owner/sign-in`.
- `DEMO_OWNER_ACCESS_CODE`: ต้องตั้งค่าใน preview และ production / required on
  preview and production, including self-hosted `next start`, with at least 12
  characters or sign-in returns 404. Only a local dev server (`NODE_ENV` is not
  `production` and `VERCEL_ENV` is unset or `development`) may omit it. Store it
  in the deployment secret settings. The form only receives whether a code is required.

The plugin enforces a trusted same-origin POST, compares code digests with
`timingSafeEqual`, limits attempts using Postgres, and creates Better Auth's own
session cookie. Only the fixed `demo-owner` user can be promoted by this endpoint.
Demo owner sessions expire after one hour. Disabling `DEMO_OWNER_ENABLED` revokes
owner access for existing demo sessions on pages, APIs and store tools.
No owner is seeded automatically. `/admin` is dynamic, noindex and disallowed in
robots. Reach it directly or from `/admin/sign-in`; there is no public shop link.

After deployment, verify owner sign-in without a phone, shopper 403, the admin
chat header and separate session, approving and declining a write, stale approval
rejection, and updated storefront/catalog prices. Use only fake products and
mock payments. Discounts have no automatic expiry: end them explicitly in chat.
The local-only `pnpm db:restore-demo` updates existing seed products and records a
reset audit row without deleting any rows.

## Owner approval idempotency migration 0005

`0005_owner_audit_interaction_unique.sql` adds a partial unique index on
`owner_audit_log.interaction_id` (`WHERE interaction_id IS NOT NULL`). Owner store
writes now record `<eve session id>:<call id>` there, so an approved call that eve
delivers twice changes the store once: the second delivery returns the recorded
result (`applied: true, replayed: true`) without writing, and a concurrent duplicate
is rolled back by the index. Rows written before
this change have `interaction_id` NULL and are unaffected, so the index builds on
existing data. It is hand-written, additive and safe to apply again.

Production builds apply it through `pnpm db:migrate`. For a hand-applied upgrade,
execute the complete file, then record its ledger row in the same transaction
(SHA-256 of the exact file bytes, journal `when`):

```sql
INSERT INTO drizzle.__drizzle_migrations (hash, created_at)
SELECT expected.hash, expected.created_at
FROM (VALUES
  ('0db6504515177e7a90e8dc97eddf061360b16e44a356c30cfaad689d15ab89fa', 1796896800000::bigint)
) AS expected(hash, created_at)
WHERE NOT EXISTS (
  SELECT 1 FROM drizzle.__drizzle_migrations AS existing
  WHERE existing.created_at = expected.created_at
);
```

Apply it before any deploy of this code reaches that database. Without the index,
a re-delivery that arrives after the first one committed is still refused by the
recorded-result check, but a delivery that starts before the first commits can
still apply a second time if the product returns to the shown values in between.
The index is what closes that race.
