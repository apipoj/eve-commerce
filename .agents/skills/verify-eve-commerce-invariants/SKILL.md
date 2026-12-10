---
name: verify-eve-commerce-invariants
description: Exhaustive bounded model check of two eve-commerce invariants. (1) Checkout money and order state under concurrent checkout, payment retry, link expiry and owner cancel/fulfil. (2) The owner approval state machine and authorization boundary under concurrent approve/reject/execute, stale snapshots, role revocation and replayed execution. Each guard is tied to an exact source anchor, with fingerprints for drift. Use after changing lib/commerce/checkout.ts, lib/commerce/payment-link.ts, lib/admin/store-ops.ts, lib/admin/approval.ts, lib/admin/identity.ts, lib/admin/owner-tools.ts, or the eve version.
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

It runs about 25 s in total: checkout-money explores 973,096 states and approval explores 79,506 states.

## Reading the result

The checker is `model/checker.py` 1.0.0. It does an explicit-state breadth-first search, so every counterexample printed is a shortest trace. The `RESULT:` line lists the violated property IDs, which makes a new failure easy to spot even when the baseline is already nonzero.

| Exit | Status | Meaning |
| --- | --- | --- |
| 0 | `EXHAUSTIVE_BOUNDED_PASS` | Every reachable state within the bounds was explored, every property held, every witness was reached, and the mapping is fresh. |
| 1 | `COUNTEREXAMPLE` | At least one property fails. The shortest trace is printed in domain terms. |
| 2 | usage or prerequisite error | |
| 3 | `STALE_MAPPING` | No counterexample, but a covered file fingerprint, an anchor or the eve pin drifted. The verdict is not valid for this revision until the mapping is reviewed. |
| 4 | `INCOMPLETE` | The state cap was hit, or a non-vacuity witness was never reached. |

Per-property verdicts are printed even when the overall status is nonzero.

**Witnesses** are non-vacuity checks. They show the model actually reaches the interesting behavior, so an over-constrained model cannot pass trivially:

- checkout-money: order paid, fulfilled, cancelled, a two-line order, a payment retry that returns ok, an expired link refused, a cancelled order not payable, a relink refused after pay, an insufficient-stock rollback, and an empty cart refused;
- owner-approval: an approved write applied, a stale approval refused, a rejected request, a revoked owner refused, another principal refused, a request denied at policy, and a replayed execution refused.

## Baseline verdict at dcab28c

The baseline exits 1 because of two counterexamples. Both are preserved as findings, and neither the product code nor the properties were changed to hide them.

- **CK6 COUNTEREXAMPLE (genuine product defect)**: two Place order submits read the same cart before either commits, and both commit, giving 2 payable orders for 1 towel. Every step maps to `createOrder` (cart read without a lock, then a conditional stock decrement that succeeds while stock remains, then the cart delete). It was reproduced live against the real app: 6 parallel `createOrderAction` posts with one towel in the cart created 4 `new` orders of 199 THB. Fix direction (not applied): lock or claim the cart rows inside the transaction (`SELECT ... FOR UPDATE` on `cart_items`, or delete with `RETURNING` and build the order from the deleted rows), or add an idempotency key per submit.
- **AP4 COUNTEREXAMPLE (conditional finding)**: if eve delivers one approved execution twice, the second delivery passes the snapshot check whenever the product has returned to the shown values (ABA). For example, stock goes 1 to 2 by the approved +1, a shopper order takes it back to 1, and the replay applies +1 again. Product code has no idempotency key: `interactionId` is accepted by `perform` but `owner-tools.ts` never passes it, and `owner_audit_log.interaction_id` is not unique. Whether this is reachable depends on eve 1.2.0 delivery semantics, which are assumed here and not verified. With `--deliveries 1` (eve runs each approved call exactly once), AP4 is `EXHAUSTIVE_BOUNDED_PASS` over 44,977 states.

All other properties are `EXHAUSTIVE_BOUNDED_PASS`, all 17 witnesses are reached, and the mapping is FRESH.

## Broken-variant control

```sh
bash .agents/skills/verify-eve-commerce-invariants/bin/broken-variant-control [--evidence-dir DIR]
```

1. Runs the baseline.
2. Copies the tree to a temp dir and breaks two mapped guards in the copy only:
   - **M1** drops `eq(orders.status, "new")` from the paid UPDATE in `markOrderPaidByToken`;
   - **M2** deletes `assertSnapshot(row, input.expected)` from `store-ops.ts`.
3. Runs the unmodified checker on the copy.
4. Deletes the copy, reruns the baseline, and compares.

It requires all of the following:

| Requirement | Detection type |
| --- | --- |
| Exit 1 | |
| Fingerprint drift on both files | Automatic |
| Anchors C5 and A3 missing, so those guards are switched off in the model | Anchor-derived |
| CK4 and CK5 newly violated (M1): cancelled then paid, and double pay | |
| AP3 newly violated (M2): stale write applied | |
| AP3 also violated with `--deliveries 1`, so M2's detection does not lean on replay. Trace: O reads (100, 2), requests 100 to 120, approves; a shopper order lands; execute applies onto (100, 1). | |
| Restored verdicts and fingerprints identical to the baseline | |

A code change that keeps every anchored literal but changes behavior elsewhere is caught only as fingerprint drift (exit 3, or noted next to a counterexample), and needs a manual mapping review. The model does not re-derive arbitrary TypeScript.

## Evidence

Written to `${TMPDIR:-/tmp}/verify-eve-commerce-invariants/<run>/`: `checker.log` (full output) and `result.json` (statuses, state counts, mapping, traces). The control writes `baseline`, `broken` and `restored` logs and JSON under `${TMPDIR:-/tmp}/verify-eve-commerce-invariants-control/<run>/`. Nothing is written to the repository.

## When to remap

Mark the verdict stale and review `model/source-map.json` in the same PR when any of these change:

- a covered file listed in `files`, including the order status enum in `lib/db/schema/commerce.ts` and the `expected` snapshot schema in `lib/admin/store-input.ts` (fingerprinted, not anchored, so drift there needs a manual review);
- a transaction boundary in `createOrder`, `markOrderPaidByToken` or `perform`;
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
