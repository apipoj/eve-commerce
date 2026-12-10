# owner-approval model (AP1 to AP6)

**Tool**: `model/checker.py` 1.1.0, explicit-state BFS, Python 3.9+ standard library. Recorded run: Python 3.14.2.

**Command**: `bash .agents/skills/verify-eve-commerce-invariants/bin/verify-eve-commerce-invariants --model approval`

**Reviewed revision**: the apipoj/eve-commerce#7 fix on top of `d268353`. Fingerprints are in `model/source-map.json`. The `eve` dependency is pinned at `1.2.0`.

## State

- one product (price, stock);
- O's owner role (owner or revoked);
- O's last read snapshot;
- interactions: initiator, kind, the shown snapshot (`expected`), target, decision, approver, delivery count, application count, and whether each application matched the snapshot and the initiating owner. Every application writes one audit row with the call's interaction id in the same transaction, so an application count above 0 means that audit row exists;
- the count of shopper orders;
- the count of role toggles.

## Starting state

1. Price 100, stock 2.
2. O holds the owner role in `auth_user`.
3. No interactions.

## Bounds

| Bound | Value |
| --- | --- |
| Prices | {100, 120} |
| Stock | 0 to 2 |
| Principals | O (owner principal; requests from its last read, which may be stale); X (signed-in shopper; requests from current values); O2 (second owner principal; approves or rejects only) |
| Requests | At most 2 (set price to the other value, or adjust stock by +1 or -1 within 0 to 2) |
| Approvers | Any principal may approve or reject a pending request |
| Delivery | Each approved call is executed up to 2 times (at-least-once delivery). `--deliveries 1` assumes exactly-once. |
| Shopper orders | At most 2, each taking 1 unit |
| Role toggles | At most 2 revoke/restore toggles of O's role |

The exhaustive run explores 78,228 states and 230,020 transitions in under 1 s (44,977 states with `--deliveries 1`).

## Transitions and source mapping

| Model step | Source symbol | Anchor | Model guard |
| --- | --- | --- | --- |
| request: approval policy | `owner-tools.ts` `write().approval.request` calling `approval.ts` `ownerApprovalPolicy` | A6 `await ops.perform(actor, name, toolInput, { dryRun: true });`; A7 `return { type: "denied" as const, reason: denialReason(error) };` | policy_dry_run (role and snapshot are checked before asking, otherwise denied) |
| who counts as owner | `identity.ts` `isOwnerPrincipal`, `ownerActor` | A1B `principal.attributes?.role === "owner" &&`; A1 `auth.current?.principalId !== auth.initiator?.principalId) return null;` | owner_principal_required, approver_bound_to_initiator |
| approve / reject | eve runtime (not product code) | DEP_EVE `"eve": "1.2.0"` | decision only from pending; assumed |
| execute | `owner-tools.ts` `write().execute` | A5 `if (!actor) throw new OwnerRequired();` | execute_requires_actor |
| execute: role re-read | `store-ops.ts` `perform`, `user.role` read `.for("share")` in the write transaction | A2 `if (actor?.role !== "owner" \|\| !ownerRoleEnabled(actorId, config)) throw new OwnerRequired();` | role_recheck |
| execute: snapshot binding | `store-ops.ts` `perform` productId branch, product row `FOR UPDATE` | A3 `assertSnapshot(row, input.expected);` | snapshot_check |
| execute: write | `store-ops.ts` `change()` | A4 `.where(productCas(row)).returning();` (justifies treating execute as one atomic step; mapping only) | none |
| execute: approved call identity | `owner-tools.ts` `execute` and `approvedCallKey`; `store-ops.ts` `perform` audit insert; `owner_audit_log` partial unique index in the schema and migration `0005` | A8 `const result = await ops.perform(actor, name, input, { interactionId: approvedCallKey(ctx) });`; A8B ``return `${ctx.session.id}:${ctx.callId}`;``; A9 `input, before, after, status: "applied", interactionId`; A10 `uniqueIndex("owner_audit_log_interaction_id_key")...`; A10B `CREATE UNIQUE INDEX IF NOT EXISTS owner_audit_log_interaction_id_key ...` | interaction_unique: a delivery of an already applied interaction writes nothing (checked after the role re-read, before the snapshot, as in `perform`) |
| execute: replay result | `store-ops.ts` `perform` | A11 `if (prior) return replayed(prior);` (UX: the replay returns the recorded result with `applied: true, replayed: true` and the product ids to revalidate; mapping only) | none |
| shopper order | `checkout.ts` `createOrder` conditional decrement (takes the product row lock) | covered by the checkout model | stock - 1 |
| revoke / restore | `UPDATE auth_user SET role` (blocks on the `FOR SHARE` lock until the write transaction ends) | none | toggles O's role |

## Assumptions

- eve 1.2.0 records exactly one decision per interaction, and shows the approval only to the session that initiated it. AP6 holds by construction, and is kept as a transition check so model edits cannot break it unnoticed.
- eve may re-deliver an approved execution once (adversarial, at-least-once). This is what makes AP4 meaningful.
- eve 1.2.0 keeps `ctx.callId` and `ctx.session.id` the same when it runs an approved call again, and `callId` is unique within a session (`ToolContext` in `eve/dist/src/tools/definition.d.ts` recommends `${ctx.session.id}:${ctx.callId}` as the idempotency key because a tool runs again when its step retries). Assumed, not verified here.
- The audit row and the store write commit in one transaction, and the unique index allows one committed row per interaction id. So at most one delivery commits a write, whatever the interleaving, which is why execute stays one atomic step in the model. The in-transaction lookup (A11) only turns a later re-delivery into a clean result instead of a unique-violation error.
- Postgres READ COMMITTED with the row locks above: the role re-read, the snapshot check and the write are one atomic step.
- A request only targets a value different from its snapshot. Same-value writes are excluded; a replay of one would add a second audit row without changing values.

## Exclusions

- Discount campaigns and copy edits. They follow the same snapshot pattern, but `expectedProducts` with multiple rows is not modeled.
- Order cancel and fulfil through the owner tool. Their status guards are covered in the checkout model (C9, C10).
- Demo owner sign-in rate limiting.

## Verdict after the #7 fix

AP1 to AP6 are `EXHAUSTIVE_BOUNDED_PASS` with at-least-once delivery (`--deliveries 2`, the default) and with `--deliveries 1`. All 8 witnesses are reached (6 with `--deliveries 1`).

At dcab28c, AP4 was a `COUNTEREXAMPLE`: `perform` accepted `interactionId` but `owner-tools.ts` never passed it, and `owner_audit_log.interaction_id` had no unique constraint. The old shortest trace is now the witness `replay_after_aba_refused`:

1. A shopper order takes 1 unit (stock 2 to 1).
2. O reads (100, 1).
3. O requests stock +1, and the approval shows (100, 1).
4. O approves.
5. eve executes: applied, stock 1 to 2.
6. A shopper order takes 1 unit (stock 2 to 1).
7. eve executes again (replay): the interaction is already applied, so it returns the recorded result and stock stays 1.

Removing A8 (control M4) or any other `interaction_unique` anchor brings the AP4 counterexample back. Regression tests in `lib/admin/store-ops.test.ts` drive the real owner tool `execute` and `perform` against Postgres: the ABA replay, three concurrent deliveries of one call, a delivery racing an uncommitted duplicate (rolled back by the unique index, then replayed), a replayed order cancel, the unique-index backstop, and a call without a key.

## Guard mutation matrix

| Guard off | Result |
| --- | --- |
| snapshot_check | AP3 counterexample. Also caught with `--deliveries 1`: a shopper order lands between approval and execute, and the price change applies onto (100, 1) while the approval showed (100, 2). |
| approver_bound_to_initiator | AP2 counterexample (O2 approves O's request and it applies as O2) |
| execute_requires_actor | AP2 counterexample |
| role_recheck | AP2 counterexample (a revoked owner's approved write applies) |
| owner_principal_required | No new violation: masked by role_recheck, because X has no owner role (defense in depth) |
| policy_dry_run | No new violation: execute re-checks everything. Witness `denied_at_request` unreached, so INCOMPLETE. |
| interaction_unique | AP4 counterexample with at-least-once delivery (witness `replay_after_aba_refused` unreached); no violation with `--deliveries 1` |
