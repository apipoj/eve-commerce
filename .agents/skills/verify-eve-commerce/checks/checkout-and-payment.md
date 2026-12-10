# Cart, checkout and demo payment (H03.1 to H03.10)

**Source**:

- `README.md` "Try the buyer flow" steps 3 to 5 (lines 22 to 25): one guest cart; placing the order reserves stock and returns a signed, expiring link at `/pay/<token>`; "Pay (demo)" is the only way an order gets marked paid; no card fields.
- `app/shop/actions.ts` `addProductToCart`.
- `app/cart/actions.ts:19-29` `createOrderAction`.
- `app/pay/actions.ts` `markDemoPaymentPaid`.
- `lib/commerce/checkout.ts` `createOrder` (cart lines read `FOR UPDATE OF cart_items`, then only the claimed lines deleted), `markOrderPaidByToken` (lines 230 to 249), and the address minimum at line 116.
- `lib/commerce/payment-link.ts` (HMAC and expiry).

**How the entry points are driven**: exactly as the browser does, with no app code changed.

- addProductToCart is a client-invoked server action. It is called by `POST /en/shop/cotton-bath-towel` with `Next-Action: <id>`, `Accept: text/x-component` and body `["cotton-bath-towel",2]`. The ID is looked up by `filename` and `exportedName` in `.next/server/server-reference-manifest.json`.
- createOrderAction and Pay (demo) are progressive-enhancement forms. They are posted as no-JS multipart forms, with the hidden `$ACTION_ID_*`, `$ACTION_REF_*` and `$ACTION_*` fields copied from the rendered HTML.
- All requests share one guest cookie. Database side effects are read through `docker exec psql` on the owned container. Guest IDs are validated against `^guest:[0-9a-f-]{36}$` before they go into SQL.

| ID | Action | Literal expected result |
| --- | --- | --- |
| H03.1 | addProductToCart(towel, 2) | 200 RSC whose result line has `ok: true`, `count: 2` and `value.subtotalThbSatang: 39800`. |
| H03.2 | `GET /en/cart` | 200, contains `Cotton bath towel` and `฿398.00`, plus a hidden `$ACTION_ID_<createOrderAction id>`. |
| H03.3 | createOrderAction with address `short` | 303 to `/en/cart?error=...`; zero orders for this guest. |
| H03.4 | createOrderAction with a valid made-up address | 303 to `/en/pay/<token>`. Exactly 1 order (`new`, `total_thb_satang 39800`) with one item `cotton-bath-towel|2|19900|39800`. Towel stock equals the value before minus 2. No cart rows remain for the guest. |
| H03.5 | `GET /en/pay/<token>` | 200, contains `Cotton bath towel`, `฿398.00`, `Pay (demo)` and the action form, and has no card inputs (no `autocomplete="cc-*"` or `name="card*/cc*"`). |
| H03.6 | Post the Pay (demo) form | The order is `paid` with `paid_at` set. Re-reading the page shows `Demo payment complete` and an `ORD-` reference. |
| H03.7 | Post the same Pay form again (payment retry) | Still 1 order, still `paid`, and `paid_at` unchanged to the millisecond. |
| H03.8 | `GET` the pay URL with the last token character changed | 200 page reading `This payment link does not work`, without the paid copy. |
| H03.9 | createOrderAction again with the now-empty cart | 303 to `/en/cart?error=The cart is empty.`; still 1 order. |
| H03.10 | addProductToCart(towel, 1), then 6 createOrderAction posts with a valid address sent in parallel on the same guest cookie | All 6 return 303: exactly 1 to `/en/pay/<token>` and 5 to `/en/cart?error=The cart is empty.`. Exactly 1 new order for this guest, `new` with `total_thb_satang 19900`. Towel stock equals the value before minus 1. No cart rows remain. |

**Failure control**: planted bug B2 (the total ignores quantity) makes H03.4 observe `new 19900` and the run exits 1. `pnpm test` did not catch this at dcab28c.

**Related formal property**: CK6 in `verify-eve-commerce-invariants` (one cart, one payable order). At dcab28c, 6 parallel createOrderAction posts with one towel in the cart produced 4 `new` orders of 199 THB (apipoj/eve-commerce#7). H03.10 gates the fix on the real server: without the cart row lock in `createOrder` it observes more than one `/en/pay/` redirect and more than one new order.

**Evidence**: `results.tsv` rows `H03.*`. Tokens are redacted to their first 8 characters.

**Maintenance**: update when cart or checkout copy, the server action names or files, the pay page copy, the order schema, the address rule or the payment-link format change.
