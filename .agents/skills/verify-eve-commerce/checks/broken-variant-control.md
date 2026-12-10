# Broken-variant control (CTRL)

**Purpose**: prove that the runner fails, nonzero and with the right check IDs, when real entry points break. Product code in the worktree is never changed.

**Command**:

```sh
bash .agents/skills/verify-eve-commerce/bin/broken-variant-control [--evidence-dir DIR]
```

**Procedure**:

1. Copy the tree (`git ls-files -co --exclude-standard`, which includes this skill) to `mktemp -d ${TMPDIR}/vec-broken.XXXXXX`. Ignored files (`.env*`, `node_modules`, `.next`, `.eve`) are not copied. The runner installs dependencies offline in the copy.
2. Plant the bugs below. Each replacement must match exactly once, or the control aborts with exit 2.
3. Run the worktree's runner: `verify-eve-commerce --root <copy>`.
4. Delete the copy, then run `verify-eve-commerce --root <real root>`.

| Bug | File | Change | Must fail |
| --- | --- | --- | --- |
| B1 | `app/api/admin/dashboard/route.ts` | `if (response) return response;` becomes `if (response && response.status === 401) return response;` | H04.6. A revoked owner reads store data. |
| B2 | `lib/commerce/checkout.ts` | `(sum, line) => sum + line.priceThbSatang * line.quantity,` becomes `(sum, line) => sum + line.priceThbSatang,` | H03.4. The order total is 19900 instead of 39800. |
| B3 | `app/api/catalog/route.ts` | `{ status: 400, headers: CATALOG_RESPONSE_HEADERS }` becomes `{ status: 200, ... }` | H02.3. |
| B4 | `lib/commerce/checkout.ts` | the line `.for("update", { of: cartItems });` in `createOrder` is deleted (the cart is read without a row lock, as at dcab28c) | H03.10. Several parallel Place order posts each create a payable order. |

**Expected result**:

- The broken run exits 1, and its `results.tsv` has FAIL rows for H04.6, H03.4, H02.3 and H03.10.
- The copy no longer exists.
- The restored baseline exits 0.
- The control prints `CONTROL: PASS` and exits 0.

**Observed with B4 added (apipoj/eve-commerce#7)**: the broken run failed C02.2, H02.3, H03.4, H03.10, H04.5 and H04.6. H03.10 observed `pay=4 empty=2; new orders=4 new|19900 ...; stock 40->36`, the original defect. C02.2 failed on the CK6 regression test in `lib/commerce/checkout.test.ts`. The restored baseline had 40 PASS, 0 FAIL and 1 NOT_RUN, with exit 0.

**Observed during authoring (dcab28c plus this skill)**: the broken run failed H02.3, H03.4, H04.5 and H04.6. H04.5 failed because B2 also cut revenue to 199. C02.2 (`pnpm test`) still passed with B2 planted. The restored baseline had 39 PASS, 0 FAIL and 1 NOT_RUN, with exit 0.

**Maintenance**: if a planted string stops matching (the route changed), pick an equivalent realistic bug in the same entry point and update this table in the same PR.
