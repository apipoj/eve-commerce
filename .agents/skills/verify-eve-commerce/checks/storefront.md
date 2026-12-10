# Storefront pages (H01.1 to H01.6)

**Source**:

- `README.md` "Try the buyer flow" step 1 (line 18).
- `README.md` "English storefront" (line 97: Thai default at `/shop`; line 99: language redirect with `Vary: Accept-Language, Cookie`, hreflang th/en/x-default).
- `proxy.ts` (guest cookie and language detection).
- `lib/auth/guest.ts:41-48` (cookie `eve_commerce_guest`, HttpOnly, Secure in production).
- `app/shop/[id]/page.tsx` (`data-sku`, `data-price-satang`, `data-stock`; cited by `/llms.txt`).

Entry point: `bin/http-checks.mjs` `storefront()` against `http://127.0.0.1:<A>`.

| ID | Request | Literal expected result |
| --- | --- | --- |
| H01.1 | `GET /` with `Accept-Language: th` | 307, `Location` ends with `/shop`. |
| H01.2 | `GET /shop` with `Accept-Language: th`, no cookie | 200. Body contains `ผ้าขนหนูอาบน้ำฝ้าย` and `hrefLang` links for th, en and x-default. `Set-Cookie: eve_commerce_guest=...` has `HttpOnly` and `Secure`. The page is not shared-cacheable across languages: either `Vary` includes `Accept-Language` or `Cache-Control` includes private, no-store or no-cache. |
| H01.3 | `GET /shop` with `Accept-Language: en-US,en;q=0.9`, no cookie | 307 to `/en/shop` with `Vary` containing both `Accept-Language` and `Cookie`. |
| H01.4 | `GET /en/shop` | 200, contains `Cotton bath towel` and `฿199.00`. |
| H01.5 | `GET /en/shop/cotton-bath-towel` | 200, contains `data-sku="HG-001"`, `data-price-satang="19900"`, and `data-stock="<current DB stock>"`. |
| H01.6 | `GET /en/shop/no-such-product-verify` | 404. |

**Observed finding (dcab28c), reported separately in the PR**: on the Thai 200 page, `proxy.ts` sets `Vary: Accept-Language, Cookie`, but `next start` replaces it with Next's own `Vary` (`rsc, next-router-state-tree, ...`). The page is served `Cache-Control: private, no-cache, no-store, max-age=0, must-revalidate`, so no shared cache can serve it across languages. README promises the Vary header only on the 307, and H01.3 asserts that. H01.2 therefore asserts cache safety rather than the exact header.

**Failure control**: a broken redirect, missing hreflang, a wrong price, missing data attributes or a non-404 unknown product each fail one ID.

**Evidence**: `results.tsv` rows `H01.*`, and `run.log`.

**Maintenance**: update when storefront copy, the seed towel's SKU or price, cookie options, locale rules or product page data attributes change.
