# checkout-money model (CK1 to CK6)

**Tool**: `model/checker.py` 1.0.0, explicit-state BFS, Python 3.9+ standard library. Recorded run: Python 3.14.2 on macOS.

**Command**: `bash .agents/skills/verify-eve-commerce-invariants/bin/verify-eve-commerce-invariants --model checkout`

**Reviewed revision**: `dcab28c1b4838f3f9fecd8a2a561ac3e8416d66d`. File fingerprints are in `model/source-map.json`.

## State

- stock per product;
- per-shopper cart quantities;
- per-shopper cumulative units added;
- the in-flight `createOrder` cart snapshots;
- orders: shopper, lines (product, quantity, unit price), total, status, paid counter, and the payment link set abstracted to has-valid / has-expired.

## Starting state

1. Stock towel=2 (199 THB) and sheet=1 (459 THB).
2. Empty carts.
3. No orders.

## Bounds

| Bound | Value |
| --- | --- |
| Shoppers | 2 (A and B) |
| Units per add | 1 |
| Add limits (cumulative) | A at most 2 towels and 1 sheet; B at most 1 of each |
| In-flight checkouts | At most 2 at once, across shoppers |
| Orders | At most 2 |
| Payment links per order | Unbounded; any number of links and expiries |
| Payment retries | Unbounded (self-loops) |
| Paid counter | Saturates at 2 |

The exhaustive run at dcab28c explored 973,096 states and 8,269,059 transitions in about 12 to 20 s. Raising the order bound to 3 exceeded 4,000,000 states.

## Transitions and source mapping

Atomic steps follow the transaction boundaries in the code.

| Model step | Source symbol | Anchor (exact literal in `source-map.json`) | Model guard |
| --- | --- | --- | --- |
| add 1 unit | `checkout.ts` `addToCart` | (not anchored: the check/write gap only affects cart accuracy; createOrder re-validates stock atomically) | refuse if cart line + 1 > stock |
| checkout read | `checkout.ts` `createOrder` lines select inside `db.transaction`, at READ COMMITTED, with no row lock on `cart_items` | (structure; fingerprint) | snapshot of current cart lines and prices |
| checkout commit | `createOrder` per-line conditional decrement, order insert, cart delete | C1 `sql\`${products.stock} >= ${line.quantity}\``; C2 `(sum, line) => sum + line.priceThbSatang * line.quantity,`; C3 `throw new StockError(...)` (whole tx rolls back); C4 `await tx.delete(cartItems).where(eq(cartItems.shopperId, shopperId));` | stock_guard, total_uses_quantity, order_tx_rollback, cart_cleared |
| pay | `checkout.ts` `markOrderPaidByToken` | C5 `.where(and(eq(orders.id, verified.payload.orderId), eq(orders.status, "new")))`; C6 `if (order.status === "paid" \|\| order.status === "fulfilled") return ok(order);` | pay_requires_new, pay_retry_ok |
| link expiry, pay with expired link | `payment-link.ts` `verifyPaymentLink` | C8 `if (payload.exp <= nowSeconds) return { ok: false, reason: "expired" };` | link_expiry |
| new link | `checkout.ts` `getPaymentLink` | C7 `if (order.status !== "new") {` | relink_requires_new |
| owner cancel / fulfil | `store-ops.ts` `perform` orderId branch (row `FOR UPDATE`, conditional UPDATE) | C9 `}).where(and(eq(orders.id, row.id), eq(orders.status, required))).returning();`; C9B `const required = input.action === "fulfil" ? "paid" : "new";`; C10 `stock: sql\`least(10000, ${products.stock} + ${line.quantity})\`` | owner_transition_guard, cancel_returns_stock |

When an anchor literal is missing from the checked tree, its guard is switched off in the model and the mapping is reported STALE.

## Assumptions

- Postgres READ COMMITTED (the default). A single-row conditional `UPDATE ... WHERE status = X` re-evaluates its predicate after waiting on a row lock. That is why pay, owner cancel and owner fulfil are each one atomic step.
- The `createOrder` commit holds row locks on every product it decrements, so the commit is one atomic step after the unlocked read.
- HMAC verification rejects any token not signed with `PAYMENT_LINK_SECRET`. A forged token is out of scope; H03.8 in the runtime verifier covers it.
- All tokens for one order are interchangeable apart from expiry, so the two-flag abstraction is exact.

## Exclusions

These are stated so they are not mistaken for coverage:

- **Owner price changes during checkout.** Line prices and the total come from the same single SELECT in `createOrder` (anchor C2), so a concurrent price change cannot split them.
- **Owner stock adjust and set-stock.** Excluded here. The 10000 cap in C10 (`least(10000, ...)`) never binds because stock stays at or below the initial value. A cancel after a restock to the cap would silently drop the returned units, which is a design edge and not modeled.
- **Lost cart adds.** A unit added while a checkout of the same cart is in flight is deleted by C4 without being ordered. That is not a money property: it is billed for fewer units, never more. It is reachable in this model, but no property asserts on it.
- **Cart quantity edits (`setCartItem`), discounts, Agentcard orders, and multiple currencies.**

## Verdict at dcab28c

- CK1 to CK5: `EXHAUSTIVE_BOUNDED_PASS`.
- CK6: `COUNTEREXAMPLE`, a genuine defect. Shortest trace:
  1. A adds 1 towel to cart.
  2. A presses Place order: createOrder reads cart [towel x1 @199].
  3. A presses Place order again: createOrder reads cart [towel x1 @199].
  4. The first transaction commits: order #1, 199 THB, stock 2 to 1, cart cleared.
  5. The second transaction commits: order #2, 199 THB, stock 1 to 0, cart cleared.

  Result: one cart, two payable orders. Each step is possible in `createOrder` as written. Live reproduction on 2026-12-10: with one towel in the cart, 6 parallel no-JS `createOrderAction` posts returned 4 redirects to `/en/pay/...` and 2 `The cart is empty`, and the database held 4 orders of `new|19900` for that guest.

## Guard mutation matrix

Each guard switched off in turn, observed while writing this skill:

| Guard off | Result |
| --- | --- |
| stock_guard | CK1 counterexample |
| total_uses_quantity | CK3 counterexample |
| order_tx_rollback | CK2 counterexample |
| cancel_returns_stock | CK2 counterexample |
| pay_requires_new | CK2, CK4 and CK5 counterexamples |
| owner_transition_guard | CK2 and CK4 counterexamples |
| cart_cleared | CK6 only, already failing |
| link_expiry | witness `expired_link_refused` unreached, so INCOMPLETE |
| pay_retry_ok | witness `pay_retry_ok` unreached |
| relink_requires_new | witness `relink_refused_after_pay` unreached |

The last three are UX guards, not money guards. The witness check still flags their removal.
