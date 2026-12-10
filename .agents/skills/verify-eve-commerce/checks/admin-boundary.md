# Owner admin boundary (H04.1 to H04.6)

**Source**:

- `README.md` "Owner workflow" (line 32): a Better Auth session with a database-only owner role, separate from shopper sign-in; the demo owner exists only with `DEMO_OWNER_ENABLED=true`; production needs an access code of at least 12 characters.
- `lib/admin/authz.ts:31-51` `getOwnerAccess` and `ownerAccessResponse` (401 or 403, `Cache-Control: no-store`).
- `app/admin/(owner)/layout.tsx` (`requirePageOwner`: redirect to sign-in, or forbidden).
- `app/api/admin/dashboard/route.ts:5-10`.
- `lib/auth/demo-owner.ts:16-50` (trusted-origin check, rate limit, access code).
- `next.config.ts` headers (`X-Robots-Tag: noindex, nofollow` for `/admin`).

| ID | Request | Literal expected result |
| --- | --- | --- |
| H04.1 | `GET /admin` with no cookie | 307 to `/admin/sign-in`; `X-Robots-Tag: noindex, nofollow`. |
| H04.2 | `GET /api/admin/dashboard` with no cookie | 401; body contains `Sign in required`; `Cache-Control: no-store`. |
| H04.3 | Same, with a shopper guest cookie from `/shop` | 401. |
| H04.4 | `POST /api/auth/demo-owner/sign-in`, first with a wrong code and trusted Origin, then with the right code and `Origin: https://attacker.invalid` | 401, then 403. Neither response sets a cookie. |
| H04.5 | The same endpoint with the run's code and `Origin: https://verify-eve-commerce.invalid` | 200 with a `session_token` cookie. With that cookie, `/api/admin/dashboard` returns 200 with `sales.paidCount >= 1` and `sales.revenueThb >= 398` (the H03 order), and `/admin` returns 200 containing `Store owner`. |
| H04.6 | `update auth_user set role='shopper' where id='demo-owner'`, then the same requests with the same cookie | Dashboard 403 with `Owner access required`; `/admin` 403. The role is restored afterwards, in a `finally` block. |

**Failure control**: planted bug B1 lets a 403 fall through in the dashboard route. H04.6 then observes 200 with store data, and the run exits 1. B2 also fails H04.5, because revenue becomes 199.

**Limits**: the owner chat tools and their approval cards are not driven here. `verify-eve-commerce-invariants` models that state machine. Shopper phone OTP is not covered.

**Evidence**: `results.tsv` rows `H04.*`. The access code and session cookie are redacted.

**Maintenance**: update when the owner sign-in endpoint, authz responses, owner page copy, the role column or the demo owner policy change.
