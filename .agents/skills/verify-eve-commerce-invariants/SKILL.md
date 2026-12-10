---
name: verify-eve-commerce-invariants
description: Exhaustive bounded model check of two eve-commerce invariants. (1) Checkout money and order state under concurrent checkout, payment retry, link expiry and owner cancel/fulfil. (2) The owner approval state machine and authorization boundary under concurrent approve/reject/execute, stale snapshots, role revocation and replayed execution. Each guard is tied to an exact source anchor, with fingerprints for drift. Use after changing lib/commerce/checkout.ts, lib/commerce/payment-link.ts, lib/admin/store-ops.ts, lib/admin/approval.ts, lib/admin/identity.ts, lib/admin/owner-tools.ts, lib/db/schema/admin.ts, the owner_audit_log interaction index migration, or the eve version.
---

# Verify eve-commerce invariants

## Properties

| Model | Property | User-visible consequence of a violation |
| --- | --- | --- |
| checkout-money | CK1 stock never negative | Overselling |
| | CK2 stock conserved (stock + units held by new/paid/fulfilled orders == initial) | Units vanish, or are counted twice |
| | CK3 total == sum(unit price x quantity) > 0 | Buyer charged the wrong amount |
| | CK4 status moves only new to paid to fulfilled, or new to cancelled | A cancelled order gets paid, or a paid order gets cancelled |
| | CK5 an order is marked paid at most once | Payment retry charges twice |
| | CK6 units billed across a shopper's orders never exceed units they added | One cart turns into several payable orders (double charge) |
| owner-approval | AP1 applied only if the decision is approved | A store change without owner approval |
| | AP2 applied by the initiating owner principal, holding the role at commit | Another principal, or a revoked owner, changes the store |
| | AP3 applied from exactly the values shown in the approval | Owner approves 100 to 120, but the write lands on a different current state |
| | AP4 an approved interaction changes the store at most once | One approval applies twice |
| | AP5 a rejected or denied interaction is never applied | Owner says no, and the change happens anyway |
| | AP6 a decision is final | An approval flips after it was decided |

Model, bounds, assumptions, exclusions and source mapping: [checks/checkout-money.md](checks/checkout-money.md) and [checks/owner-approval.md](checks/owner-approval.md). Machine-readable mapping: [model/source-map.json](model/source-map.json).

## Prerequisites

`python3` 3.9 or newer, standard library only. There is no solver and no `node_modules`, and no network or database is needed. The checker runs under `python3 -I`, so environment variables, user site packages and the current directory cannot inject code.

## Rerun command

From the repository root:

```sh
bash .agents/skills/verify-eve-commerce-invariants/bin/verify-eve-commerce-invariants
# options: --root DIR --evidence-dir DIR --model all|checkout|approval --max-states N
#          --deliveries 1|2 (approval model: 2 = at-least-once, the default; 1 = assume eve runs each approved call once)
#          --witness-traces
```

It runs about 3 s in total: checkout-money explores 187,947 states and approval explores 78,228 states.

## Reading the result

The checker is `model/checker.py` 1.1.0. It does an explicit-state breadth-first search, so every counterexample printed is a shortest trace. The `RESULT:` line lists the violated property IDs, which makes a new failure easy to spot even when the baseline is already nonzero.

| Exit | Status | Meaning |
| --- | --- | --- |
| 0 | `EXHAUSTIVE_BOUNDED_PASS` | Every reachable state within the bounds was explored, every property held, every witness was reached, and the mapping is fresh. |
| 1 | `COUNTEREXAMPLE` | At least one property fails. The shortest trace is printed in domain terms. |
| 2 | usage or prerequisite error | |
| 3 | `STALE_MAPPING` | No counterexample, but a covered file fingerprint, an anchor or the eve pin drifted. The verdict is not valid for this revision until the mapping is reviewed. |
| 4 | `INCOMPLETE` | The state cap was hit, or a non-vacuity witness was never reached. |

Per-property verdicts are printed even when the overall status is nonzero.

**Witnesses** are non-vacuity checks. They show the model actually reaches the interesting behavior, so an over-constrained model cannot pass trivially:

- checkout-money: order paid, fulfilled, cancelled, a two-line order, a payment retry that returns ok, an expired link refused, a cancelled order not payable, a relink refused after pay, an insufficient-stock rollback, an empty cart refused, and a cart line added during an in-flight checkout kept in the cart;
- owner-approval: an approved write applied, a stale approval refused, a rejected request, a revoked owner refused, another principal refused, a request denied at policy, a replayed execution refused, and a replay refused after the product returned to the shown values (the ABA case).

## Verdict after the issue #7 fix

Both models exit 0: every property is `EXHAUSTIVE_BOUNDED_PASS`, all 19 witnesses are reached, and the mapping is FRESH. With `--deliveries 1` the approval model also passes (44,977 states, 6 witnesses).

The baseline at `dcab28c` had two counterexamples (apipoj/eve-commerce#7). Both are fixed in product code. The properties were not weakened.

- **CK6 (was a genuine defect)**: two Place order submits read the same cart before either committed, and both committed (live: 6 parallel posts with one towel made 4 payable orders). Fix: `createOrder` reads the cart with `SELECT ... FOR UPDATE OF cart_items` (anchor C11) and deletes exactly the claimed lines (C4). A second submit on the same cart waits for the first transaction, then finds those lines deleted and gets `EMPTY_CART`. A line added for another product meanwhile stays in the cart. Removing the lock brings the original 5-step counterexample back (control M3).
- **AP4 (was conditional on eve re-delivery)**: a replayed approved execution passed the snapshot check whenever the product had returned to the shown values (ABA). Fix: the owner tool passes `<eve session id>:<call id>` as `interactionId` (A8, A8B), `perform` records it in the audit row written in the same transaction as the store write (A9), and a partial unique index on `owner_audit_log.interaction_id` (A10 schema, A10B migration `0005`) allows one committed write per approved call. A re-delivery returns the recorded result with `applied: true, replayed: true` and writes nothing (A11), so the approval card and the assistant still report the change as done. The witness `replay_after_aba_refused` reaches the old counterexample trace and shows the replay refused. Removing the key brings AP4 back (control M4).

## Broken-variant control

```sh
bash .agents/skills/verify-eve-commerce-invariants/bin/broken-variant-control [--evidence-dir DIR]
```

1. Runs the baseline.
2. Copies the tree to a temp dir and breaks four mapped guards in the copy only:
   - **M1** drops `eq(orders.status, "new")` from the paid UPDATE in `markOrderPaidByToken`;
   - **M2** deletes `assertSnapshot(row, input.expected)` from `store-ops.ts`;
   - **M3** drops the cart row lock `.for("update", { of: cartItems })` from `createOrder`;
   - **M4** stops `owner-tools.ts` from passing `approvedCallKey(ctx)` to `perform`.
3. Runs the unmodified checker on the copy.
4. Deletes the copy, reruns the baseline, and compares.

It requires all of the following:

| Requirement | Detection type |
| --- | --- |
| Baseline exit 0, every property `EXHAUSTIVE_BOUNDED_PASS` | |
| Exit 1 | |
| Fingerprint drift on `checkout.ts`, `store-ops.ts` and `owner-tools.ts` | Automatic |
| Anchors C5, A3, C11 and A8 missing, so those guards are switched off in the model | Anchor-derived |
| CK4 and CK5 newly violated (M1): cancelled then paid, and double pay | |
| AP3 newly violated (M2): stale write applied | |
| CK6 newly violated (M3): two payable orders from one cart | |
| AP4 newly violated (M4): a replayed approval applies twice | |
| AP3 also violated with `--deliveries 1`, so M2's detection does not lean on replay. Trace: O reads (100, 2), requests 100 to 120, approves; a shopper order lands; execute applies onto (100, 1). | |
| Restored verdicts and fingerprints identical to the baseline | |

A code change that keeps every anchored literal but changes behavior elsewhere is caught only as fingerprint drift (exit 3, or noted next to a counterexample), and needs a manual mapping review. The model does not re-derive arbitrary TypeScript.

## Evidence

Written to `${TMPDIR:-/tmp}/verify-eve-commerce-invariants/<run>/`: `checker.log` (full output) and `result.json` (statuses, state counts, mapping, traces). The control writes `baseline`, `broken` and `restored` logs and JSON under `${TMPDIR:-/tmp}/verify-eve-commerce-invariants-control/<run>/`. Nothing is written to the repository.

## When to remap

Mark the verdict stale and review `model/source-map.json` in the same PR when any of these change:

- a covered file listed in `files`, including the order status enum in `lib/db/schema/commerce.ts` and the `expected` snapshot schema in `lib/admin/store-input.ts` (fingerprinted, not anchored, so drift there needs a manual review);
- a transaction boundary or row lock in `createOrder`, `markOrderPaidByToken` or `perform`;
- how the owner tool derives the approved call key, or the `owner_audit_log.interaction_id` unique index;
- the order status set;
- the payment-link format;
- `ownerActor` or `isOwnerPrincipal`;
- the approval policy;
- the `eve` dependency version.

After the review, update the hashes, rerun the baseline and the control, and paste both.

Proof limits:

- The models are finite and bounded (see the check pages). This is not an unbounded proof.
- Postgres READ COMMITTED row-lock semantics are assumed.
- eve's decision recording is assumed.
- Only safety properties are checked. There are no liveness properties, so scheduler fairness is not needed.
