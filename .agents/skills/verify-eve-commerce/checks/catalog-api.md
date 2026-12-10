# Catalog API (H02.1 to H02.4)

**Source**:

- `app/api/catalog/route.ts:13-34`: GET only; 400 on a bad query, at line 16.
- `lib/storefront/catalog-api.ts:11`: `CATALOG_RESPONSE_HEADERS`.
- `/llms.txt` "How agents can shop" step 1: read-only, up to 30 items, every response has `"demo": true`.
- `README.md` line 99: `/api/catalog` has `urlEn` and `categoryNameEn`.

| ID | Request | Literal expected result |
| --- | --- | --- |
| H02.1 | `GET /api/catalog` | 200 with `content-type` application/json, `cache-control: no-store` and `x-robots-tag` containing `noindex`. Body has `demo: true`, `currency: "THB"`, and `count == products.length == min(DB product count, 30)`. `cotton-bath-towel` has `priceSatang == 19900` and `url == https://verify-eve-commerce.invalid/shop/cotton-bath-towel`, which is the configured origin, not loopback. |
| H02.2 | `GET /api/catalog?q=towel` | 200, `query.q == "towel"`, results include `cotton-bath-towel`. |
| H02.3 | `GET /api/catalog?category=not-a-category` | 400, `demo: true`, and the error lists the allowed categories (`home, kitchen, ...`). |
| H02.4 | `GET /api/catalog?category=home` | 200, `count > 0`, and every product has `category == "home"`. |

**Failure control**: planted bug B3 changes line 16 to answer 200. H02.3 then fails, and the run exits 1 (see broken-variant-control.md).

**Evidence**: `results.tsv` rows `H02.*`.

**Maintenance**: update when the payload shape, headers, categories, the result limit or the seed towel change.
