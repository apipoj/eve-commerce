#!/usr/bin/env python3
"""Exhaustive bounded model checker for two eve-commerce invariants.

Zero dependencies (Python 3.9+ standard library). Breadth-first search over
every reachable state of two finite models, so every counterexample printed is
a shortest trace. Each model guard is tied to an exact source anchor in
model/source-map.json: when the anchor text is missing from the checked tree
the guard is switched off in the model and the drift is reported.

Exit codes
  0  EXHAUSTIVE_BOUNDED_PASS, mapping fresh, every witness reached
  1  COUNTEREXAMPLE in at least one property
  2  usage or prerequisite error
  3  STALE_MAPPING (fingerprint or anchor drift) and no counterexample
  4  INCOMPLETE (state cap hit or a witness unreached) and nothing above
"""

from __future__ import annotations

import argparse
import hashlib
import json
import os
import platform
import sys
import time
from collections import deque

HERE = os.path.dirname(os.path.abspath(__file__))
SOURCE_MAP = os.path.join(HERE, "source-map.json")
CHECKER_VERSION = "1.1.0"

EXIT_PASS, EXIT_CEX, EXIT_USAGE, EXIT_STALE, EXIT_INCOMPLETE = 0, 1, 2, 3, 4


# ---------------------------------------------------------------- mapping ---

def sha256_file(path):
    digest = hashlib.sha256()
    with open(path, "rb") as handle:
        for block in iter(lambda: handle.read(65536), b""):
            digest.update(block)
    return digest.hexdigest()


def scoped_text(text, start, end):
    begin = text.find(start)
    if begin < 0:
        return None
    if end is None:
        return text[begin:]
    finish = text.find(end, begin + len(start))
    return text[begin:] if finish < 0 else text[begin:finish]


def check_mapping(root, source_map):
    """Return (report, guards). guards maps a model flag to True/False."""
    report = {"files": [], "anchors": [], "pins": [], "stale": False}
    for rel, expected in sorted(source_map["files"].items()):
        path = os.path.join(root, rel)
        actual = sha256_file(path) if os.path.exists(path) else "MISSING"
        fresh = actual == expected
        report["stale"] |= not fresh
        report["files"].append({"file": rel, "expected": expected,
                                "actual": actual, "fresh": fresh})
    guards = {}
    for anchor in source_map["anchors"]:
        path = os.path.join(root, anchor["file"])
        text = open(path, encoding="utf-8").read() if os.path.exists(path) else ""
        scope = scoped_text(text, anchor["scope_start"], anchor["scope_end"])
        found = scope is not None and anchor["literal"] in scope
        report["stale"] |= not found
        report["anchors"].append({"id": anchor["id"], "file": anchor["file"],
                                  "symbol": anchor["symbol"], "found": found,
                                  "drives": anchor["drives"]})
        if anchor["drives"]:
            guards[anchor["drives"]] = guards.get(anchor["drives"], True) and found
    for pin in source_map.get("dependency_pins", []):
        path = os.path.join(root, pin["file"])
        text = open(path, encoding="utf-8").read() if os.path.exists(path) else ""
        found = pin["literal"] in text
        report["stale"] |= not found
        report["pins"].append({"id": pin["id"], "found": found,
                               "literal": pin["literal"]})
    return report, guards


# ----------------------------------------------------------------- engine ---

def explore(model, max_states):
    """BFS over every reachable state. Returns a result dict."""
    started = time.monotonic()
    index = {}
    parent = []
    states = []
    queue = deque()
    for init in model.initial_states():
        if init not in index:
            index[init] = len(states)
            states.append(init)
            parent.append((-1, "initial state"))
            queue.append(index[init])
    transitions = 0
    violations = {}
    witnesses = {name: None for name in model.WITNESSES}
    truncated = False

    def trace(state_id, last_label=None):
        steps = []
        while state_id >= 0:
            prev, label = parent[state_id]
            steps.append((label, states[state_id]))
            state_id = prev
        steps.reverse()
        if last_label is not None:
            steps.append(last_label)
        return steps

    def record(prop, state_id, extra=None):
        if prop not in violations:
            violations[prop] = trace(state_id, extra)

    for prop in model.state_violations(states[0]):
        record(prop, 0)

    while queue:
        sid = queue.popleft()
        state = states[sid]
        for label, nxt, step_props, step_witnesses in model.successors(state):
            transitions += 1
            for name in step_witnesses:
                if witnesses.get(name) is None:
                    witnesses[name] = trace(sid, (label, nxt))
            for prop in step_props:
                record(prop, sid, (label, nxt))
            if nxt in index:
                continue
            if len(states) >= max_states:
                truncated = True
                continue
            nid = len(states)
            index[nxt] = nid
            states.append(nxt)
            parent.append((sid, label))
            for prop in model.state_violations(nxt):
                record(prop, nid)
            for name in model.state_witnesses(nxt):
                if witnesses.get(name) is None:
                    witnesses[name] = trace(nid)
            queue.append(nid)
    return {
        "states": len(states),
        "transitions": transitions,
        "initial_states": len(model.initial_states()),
        "violations": violations,
        "witnesses": witnesses,
        "truncated": truncated,
        "seconds": round(time.monotonic() - started, 2),
    }


# --------------------------------------------------------- checkout model ---

STATUSES = ("new", "paid", "fulfilled", "cancelled")
ALLOWED_ORDER_MOVES = {("new", "paid"), ("paid", "fulfilled"), ("new", "cancelled")}


class CheckoutModel:
    """Cart, checkout, payment link, payment retry and owner order events.

    State: (stock, price, price_changed, carts, added, inflight, orders)
      stock/price/price_changed: per product tuples
      carts/added: per shopper, per product quantity tuples
      inflight: per shopper, tuple of cart snapshots read by createOrder. With
        the cart_lock guard, a non-empty snapshot holds FOR UPDATE row locks on
        its cart lines until its transaction ends.
      orders: tuple of (shopper, items, total, status, paid_count, links)
        items: tuple of (product, quantity, unit_price)
        links: (has_valid_link, has_expired_link). Payment tokens for one order
          are interchangeable HMAC tokens that differ only in expiry, so two
          flags represent every token set exactly.
    """

    NAME = "checkout-money"
    PRODUCTS = ("towel", "sheet")
    INITIAL_STOCK = (2, 1)
    PRICES = ((19900,), (45900,))
    SHOPPERS = ("A", "B")
    ADD_LIMIT = ((2, 1), (1, 1))  # cumulative units shopper s may add of product p
    MAX_INFLIGHT = 2
    MAX_ORDERS = 2
    PROPERTIES = {
        "CK1_STOCK_NEVER_NEGATIVE": "Stock of every product stays >= 0.",
        "CK2_STOCK_CONSERVED": "stock + units held by new/paid/fulfilled orders == initial stock, per product.",
        "CK3_TOTAL_MATCHES_LINES": "Every order has lines and total == sum(unit price x quantity) > 0.",
        "CK4_LEGAL_ORDER_TRANSITIONS": "Order status moves only new->paid->fulfilled or new->cancelled.",
        "CK5_PAID_AT_MOST_ONCE": "An order is marked paid at most once (payment retry never charges twice).",
        "CK6_ONE_CHECKOUT_PER_CART": "Units a shopper is billed for across all orders never exceed units they added to the cart (no duplicate orders from one cart).",
    }
    WITNESSES = ("order_paid", "order_fulfilled", "order_cancelled",
                 "two_line_order", "pay_retry_ok", "expired_link_refused",
                 "cancelled_order_not_payable", "relink_refused_after_pay",
                 "insufficient_stock_rollback", "empty_cart_refused",
                 "line_added_during_checkout_kept")
    BOUNDS = ("2 products (initial stock towel=2, sheet=1; prices 199 and 459 THB), "
              "2 shoppers adding 1 unit per add (A may add up to 2 towels and 1 sheet in total, B up to 1 of each), "
              "addToCart refuses a cart line above current stock and waits on a cart line locked by an in-flight checkout, "
              "<= 2 in-flight checkouts in total (any shoppers), <= 2 orders, any number of payment links "
              "and expiries per order (abstracted to has-valid / has-expired flags), "
              "unbounded payment retries (self-loops), paid counter saturates at 2")

    def __init__(self, guards):
        self.g = guards

    def initial_states(self):
        n_p, n_s = len(self.PRODUCTS), len(self.SHOPPERS)
        zero = tuple(0 for _ in range(n_p))
        return [(
            self.INITIAL_STOCK,
            tuple(p[0] for p in self.PRICES),
            tuple(False for _ in range(n_p)),
            tuple(zero for _ in range(n_s)),
            tuple(zero for _ in range(n_s)),
            tuple(() for _ in range(n_s)),
            (),
        )]

    @staticmethod
    def _set(tup, i, value):
        return tup[:i] + (value,) + tup[i + 1:]

    def successors(self, state):
        stock, price, changed, carts, added, inflight, orders = state
        out = []
        P, S = self.PRODUCTS, self.SHOPPERS
        for s, shopper in enumerate(S):
            locked = self._locked_lines(inflight[s])
            for p, product in enumerate(P):
                # addToCart: refuses when cart line would exceed current stock.
                # Its UPDATE of a cart line locked by an in-flight checkout waits
                # for that transaction; the later outcome is a separate add.
                if added[s][p] < self.ADD_LIMIT[s][p] and p not in locked:
                    nq = carts[s][p] + 1
                    if nq <= stock[p]:
                        nc = self._set(carts, s, self._set(carts[s], p, nq))
                        na = self._set(added, s, self._set(added[s], p, added[s][p] + 1))
                        out.append((f"{shopper} adds 1 {product} to cart (cart {product}={nq})",
                                    (stock, price, changed, nc, na, inflight, orders), [], []))
            # createOrder step 1: read cart lines. With cart_lock the read is
            # SELECT ... FOR UPDATE OF cart_items: while another checkout of this
            # cart holds its lines, the read waits (no step is enabled). Without
            # it, an unlocked READ COMMITTED read.
            if sum(len(x) for x in inflight) < self.MAX_INFLIGHT and not locked:
                snap = tuple((p, carts[s][p], price[p]) for p in range(len(P)) if carts[s][p] > 0)
                ni = self._set(inflight, s, tuple(sorted(inflight[s] + (snap,))))
                desc = ", ".join(f"{P[p]}x{q}@{u / 100:.0f}" for p, q, u in snap) or "empty"
                out.append((f"{shopper} presses Place order: createOrder reads cart [{desc}]",
                            (stock, price, changed, carts, added, ni, orders), [], []))
            # createOrder step 2: commit the transaction for one read snapshot
            for k, snap in enumerate(inflight[s]):
                rest = inflight[s][:k] + inflight[s][k + 1:]
                ni = self._set(inflight, s, rest)
                if not snap:
                    out.append((f"{shopper} order transaction finds no lines: EMPTY_CART",
                                (stock, price, changed, carts, added, ni, orders), [], ["empty_cart_refused"]))
                    continue
                if len(orders) >= self.MAX_ORDERS:
                    continue
                new_stock = list(stock)
                failed = False
                for p, q, _u in snap:
                    if self.g["stock_guard"] and new_stock[p] < q:
                        failed = True
                        if self.g["order_tx_rollback"]:
                            break
                        continue
                    new_stock[p] -= q
                if failed and self.g["order_tx_rollback"]:
                    out.append((f"{shopper} order transaction: INSUFFICIENT_STOCK, rolled back",
                                (stock, price, changed, carts, added, ni, orders), [], ["insufficient_stock_rollback"]))
                    continue
                if failed:
                    # without rollback the decrements already made persist
                    out.append((f"{shopper} order transaction fails midway WITHOUT rollback",
                                (tuple(new_stock), price, changed, carts, added, ni, orders), [], []))
                    continue
                if self.g["total_uses_quantity"]:
                    total = sum(u * q for _p, q, u in snap)
                else:
                    total = sum(u for _p, _q, u in snap)
                nc = carts
                if self.g["cart_cleared"]:
                    # DELETE exactly the claimed lines (shopper and product IN lines)
                    claimed = {p for p, _q, _u in snap}
                    nc = self._set(carts, s, tuple(0 if p in claimed else carts[s][p] for p in range(len(P))))
                order = (s, snap, total, "new", 0, (True, False))
                witnesses = ["two_line_order"] if len(snap) > 1 else []
                if any(nc[s]):
                    witnesses.append("line_added_during_checkout_kept")
                out.append((f"{shopper} order transaction commits: order #{len(orders) + 1} "
                            f"total {total / 100:.0f} THB, stock -> {tuple(new_stock)}, claimed cart lines deleted",
                            (tuple(new_stock), price, changed, nc, added, ni, orders + (order,)), [], witnesses))
        for p, product in enumerate(P):
            if len(self.PRICES[p]) > 1 and not changed[p]:
                np_ = self._set(price, p, self.PRICES[p][1])
                out.append((f"owner changes {product} price to {self.PRICES[p][1] / 100:.0f} THB",
                            (stock, np_, self._set(changed, p, True), carts, added, inflight, orders), [], []))
        for o, order in enumerate(orders):
            out.extend(self._order_events(state, o, order))
        return out

    def _locked_lines(self, snaps):
        """Cart lines of one shopper locked by its in-flight checkouts."""
        if not self.g["cart_lock"]:
            return set()
        return {p for snap in snaps for p, _q, _u in snap}

    def _order_events(self, state, o, order):
        stock, price, changed, carts, added, inflight, orders = state
        shopper, items, total, status, paid, links = order
        tag = f"order #{o + 1}"
        out = []

        def with_order(new_order, new_stock=stock):
            return (new_stock, price, changed, carts, added, inflight,
                    self._set(orders, o, new_order))

        def moved(old, new):
            return [] if old == new or (old, new) in ALLOWED_ORDER_MOVES else ["CK4_LEGAL_ORDER_TRANSITIONS"]

        valid, expired = links
        if valid:
            out.append((f"payment link(s) of {tag} expire",
                        with_order((shopper, items, total, status, paid, (False, True))), [], []))
        if expired and self.g["link_expiry"]:
            out.append((f"buyer presses Pay (demo) on {tag} with an expired link: EXPIRED_LINK",
                        state, [], ["expired_link_refused"]))
        if valid or (expired and not self.g["link_expiry"]):
            label = f"buyer presses Pay (demo) on {tag}"
            if not self.g["pay_requires_new"]:
                out.append((f"{label}: UPDATE without status guard marks it paid",
                            with_order((shopper, items, total, "paid", min(paid + 1, 2), links)),
                            moved(status, "paid"), []))
            elif status == "new":
                out.append((f"{label}: new -> paid",
                            with_order((shopper, items, total, "paid", min(paid + 1, 2), links)),
                            [], ["order_paid"]))
            elif status in ("paid", "fulfilled"):
                if self.g["pay_retry_ok"]:
                    out.append((f"{label} again: already {status}, returns ok, no second charge",
                                state, [], ["pay_retry_ok"]))
            else:
                out.append((f"{label}: cancelled order, ORDER_NOT_PAYABLE", state, [],
                            ["cancelled_order_not_payable"]))
        if status == "new" or not self.g["relink_requires_new"]:
            if not valid:
                out.append((f"shopper asks for a new payment link for {tag}",
                            with_order((shopper, items, total, status, paid, (True, expired))), [], []))
        else:
            out.append((f"shopper asks for a new link for {status} {tag}: ORDER_NOT_PAYABLE",
                        state, [], ["relink_refused_after_pay"]))
        guard = self.g["owner_transition_guard"]
        if status == "new" or not guard:
            new_stock = list(stock)
            if self.g["cancel_returns_stock"]:
                for p, q, _u in items:
                    new_stock[p] = min(10000, new_stock[p] + q)
            out.append((f"owner approves cancel of {tag} ({status} -> cancelled), stock returned",
                        with_order((shopper, items, total, "cancelled", paid, links), tuple(new_stock)),
                        moved(status, "cancelled"), ["order_cancelled"] if status == "new" else []))
        if status == "paid" or not guard:
            out.append((f"owner approves fulfil of {tag} ({status} -> fulfilled)",
                        with_order((shopper, items, total, "fulfilled", paid, links)),
                        moved(status, "fulfilled"), ["order_fulfilled"] if status == "paid" else []))
        return out

    def state_violations(self, state):
        stock, _price, _changed, _carts, added, _inflight, orders = state
        bad = []
        if any(x < 0 for x in stock):
            bad.append("CK1_STOCK_NEVER_NEGATIVE")
        for p in range(len(self.PRODUCTS)):
            held = sum(q for o in orders if o[3] in ("new", "paid", "fulfilled")
                       for pp, q, _u in o[1] if pp == p)
            if stock[p] + held != self.INITIAL_STOCK[p]:
                bad.append("CK2_STOCK_CONSERVED")
                break
        for o in orders:
            if not o[1] or o[2] <= 0 or o[2] != sum(u * q for _p, q, u in o[1]):
                bad.append("CK3_TOTAL_MATCHES_LINES")
                break
        if any(o[4] > 1 for o in orders):
            bad.append("CK5_PAID_AT_MOST_ONCE")
        for s in range(len(self.SHOPPERS)):
            for p in range(len(self.PRODUCTS)):
                billed = sum(q for o in orders if o[0] == s for pp, q, _u in o[1] if pp == p)
                if billed > added[s][p]:
                    bad.append("CK6_ONE_CHECKOUT_PER_CART")
                    break
            else:
                continue
            break
        return bad

    def state_witnesses(self, state):
        return []

    def describe(self, state):
        stock, price, _c, carts, added, inflight, orders = state
        parts = [f"stock={dict(zip(self.PRODUCTS, stock))}"]
        for s, name in enumerate(self.SHOPPERS):
            parts.append(f"{name}: cart={carts[s]} added={added[s]} in-flight={len(inflight[s])}")
        for i, o in enumerate(orders):
            items = ",".join(f"{self.PRODUCTS[p]}x{q}" for p, q, _u in o[1])
            parts.append(f"order#{i + 1}({self.SHOPPERS[o[0]]},{items},{o[2] / 100:.0f}THB,{o[3]},paid_count={o[4]})")
        return "; ".join(parts)


# --------------------------------------------------------- approval model ---

PRINCIPALS = ("O", "O2", "X")
PRINCIPAL_TEXT = {"O": "owner O", "O2": "second owner O2", "X": "signed-in shopper X"}
OWNER_PRINCIPALS = {"O", "O2"}


class ApprovalModel:
    """Owner write requests, approval decisions, execution and races.

    State: (product, roles, last_read, interactions, ext_orders, role_toggles)
      product: (price, stock)
      roles: per principal True when auth_user.role == 'owner'
      last_read: per principal snapshot read by owner-product-lookup or None
      interactions: tuple of
        (initiator, kind, expected, target, status, approver, executions,
         applications, applied_snapshot_ok, applied_actor_ok)
    """

    NAME = "owner-approval"
    PRICES = (100, 120)
    MAX_REQUESTS = 2
    MAX_EXECUTIONS = 2
    MAX_EXT_ORDERS = 2
    MAX_ROLE_TOGGLES = 2
    PROPERTIES = {
        "AP1_APPLIED_ONLY_IF_APPROVED": "A store write is applied only for an interaction whose decision is approved.",
        "AP2_APPLIED_BY_INITIATING_OWNER": "An applied write was approved by the same owner principal that initiated it, holding the owner role at commit.",
        "AP3_APPLIED_MATCHES_SHOWN_SNAPSHOT": "An applied write starts from exactly the product values shown in the approval prompt.",
        "AP4_APPLIED_AT_MOST_ONCE": "An approved interaction changes the store at most once, even if execution is delivered twice.",
        "AP5_REFUSED_NEVER_APPLIED": "A rejected or denied interaction is never applied.",
        "AP6_DECISION_FINAL": "A decided interaction never changes decision.",
    }
    WITNESSES = ("approved_write_applied", "stale_approval_refused",
                 "rejected_request", "revoked_owner_refused", "other_principal_refused",
                 "denied_at_request", "replayed_execution_refused", "replay_after_aba_refused")
    BOUNDS = ("1 product (price in {100,120} THB, stock 0..2, start price 100 stock 2), "
              "principals O (owner, requests from its last read, possibly stale), X (signed-in shopper, "
              "requests from current values), O2 (second owner, approves/rejects only), <= 2 write requests "
              "(set price to the other listed price, or adjust stock by +1/-1 within 0..2), "
              "any principal may approve/reject a pending request, each approved call executes up to "
              "{deliveries} time(s) ({delivery_text}), <= 2 concurrent shopper orders taking stock, "
              "<= 2 revoke/restore toggles of O's owner role")

    def __init__(self, guards, deliveries=2):
        self.g = guards
        self.MAX_EXECUTIONS = deliveries
        if deliveries == 1:
            self.WITNESSES = tuple(w for w in self.WITNESSES
                                   if w not in ("replayed_execution_refused", "replay_after_aba_refused"))
        self.BOUNDS = self.BOUNDS.replace("{deliveries}", str(deliveries)).replace(
            "{delivery_text}", "at-least-once delivery" if deliveries > 1 else "exactly-once delivery assumed")

    def initial_states(self):
        return [((100, 2), (True, True, False), (None, None, None), (), 0, 0)]

    @staticmethod
    def _set(tup, i, value):
        return tup[:i] + (value,) + tup[i + 1:]

    def _actor(self, current, initiator):
        """ownerActor(auth) from lib/admin/identity.ts."""
        owner_ok = (lambda p: p in OWNER_PRINCIPALS) if self.g["owner_principal_required"] else (lambda p: True)
        if not owner_ok(current) or not owner_ok(initiator):
            return None
        if self.g["approver_bound_to_initiator"] and current != initiator:
            return None
        return current

    def _changes(self, snap):
        price, stock = snap
        for p in self.PRICES:
            if p != price:
                yield ("price", p, f"set price {price}->{p}")
        for d in (1, -1):
            if 0 <= stock + d <= 2:
                yield ("stock", d, f"adjust stock {stock}{d:+d}")

    @staticmethod
    def _apply(product, kind, target):
        price, stock = product
        return (target, stock) if kind == "price" else (price, stock + target)

    def successors(self, state):
        product, roles, last_read, inter, ext, toggles = state
        out = []
        if last_read[0] != product:
            out.append((f"{PRINCIPAL_TEXT['O']} reads current product values {product}",
                        (product, roles, self._set(last_read, 0, product), inter, ext, toggles), [], []))
        if len(inter) < self.MAX_REQUESTS:
            for who, snap in (("O", last_read[0]), ("X", product)):
                if snap is None:
                    continue
                for kind, target, text in self._changes(snap):
                    status, witness = self._policy(state, who, snap, kind, target)
                    rec = (who, kind, snap, target, status, None, 0, 0, True, True)
                    out.append((f"{PRINCIPAL_TEXT[who]} asks the owner assistant to {text} "
                                f"(approval shows before {snap}): {status}",
                                (product, roles, last_read, inter + (rec,), ext, toggles), [], witness))
        for n, rec in enumerate(inter):
            out.extend(self._interaction_events(state, n, rec))
        if ext < self.MAX_EXT_ORDERS and product[1] > 0:
            out.append(("a shopper order takes 1 unit of stock",
                        ((product[0], product[1] - 1), roles, last_read, inter, ext + 1, toggles), [], []))
        if toggles < self.MAX_ROLE_TOGGLES:
            flipped = self._set(roles, 0, not roles[0])
            out.append((f"owner O role {'revoked' if roles[0] else 'restored'} in auth_user",
                        (product, flipped, last_read, inter, ext, toggles + 1), [], []))
        return out

    def _policy(self, state, who, snap, kind, target):
        product, roles = state[0], state[1]
        if not self.g["policy_dry_run"]:
            return "pending", []
        actor = self._actor(who, who)
        if actor is None:
            return "denied", ["denied_at_request"]
        if self.g["role_recheck"] and not roles[PRINCIPALS.index(actor)]:
            return "denied", ["denied_at_request"]
        if self.g["snapshot_check"] and product != snap:
            return "denied", ["denied_at_request"]
        return "pending", []

    def _interaction_events(self, state, n, rec):
        product, roles, last_read, inter, ext, toggles = state
        who, kind, snap, target, status, approver, execs, apps, snap_ok, actor_ok = rec
        tag = f"request #{n + 1}"
        out = []

        def put(new_rec, new_product=product):
            return (new_product, roles, last_read, self._set(inter, n, new_rec), ext, toggles)

        def decision_moves(new_status):
            return [] if status == new_status or status == "pending" else ["AP6_DECISION_FINAL"]

        if status == "pending":
            for p in PRINCIPALS:
                out.append((f"{PRINCIPAL_TEXT[p]} approves {tag}",
                            put((who, kind, snap, target, "approved", p, execs, apps, snap_ok, actor_ok)),
                            decision_moves("approved"), []))
                out.append((f"{PRINCIPAL_TEXT[p]} rejects {tag}",
                            put((who, kind, snap, target, "rejected", p, execs, apps, snap_ok, actor_ok)),
                            decision_moves("rejected"), ["rejected_request"]))
        if status == "approved" and execs < self.MAX_EXECUTIONS:
            label = f"eve executes approved {tag}{' again (replayed delivery)' if execs else ''}"
            actor = self._actor(approver, who) if self.g["execute_requires_actor"] else who
            if actor is None:
                out.append((f"{label}: ownerActor is null, OwnerRequired",
                            put((who, kind, snap, target, status, approver, execs + 1, apps, snap_ok, actor_ok)),
                            [], ["other_principal_refused"]))
                return out
            if self.g["role_recheck"] and not roles[PRINCIPALS.index(actor)]:
                out.append((f"{label}: role re-read FOR SHARE is not owner, OwnerRequired",
                            put((who, kind, snap, target, status, approver, execs + 1, apps, snap_ok, actor_ok)),
                            [], ["revoked_owner_refused"]))
                return out
            if self.g["interaction_unique"] and apps:
                # owner_audit_log already holds this call's row (interaction id
                # "<session>:<call>", unique index): the replay returns the
                # recorded result and writes nothing, whatever the product is now.
                witness = ["replayed_execution_refused"]
                if not (self.g["snapshot_check"] and product != snap):
                    witness.append("replay_after_aba_refused")
                out.append((f"{label}: interaction already applied, returns the recorded result",
                            put((who, kind, snap, target, status, approver, execs + 1, apps, snap_ok, actor_ok)),
                            [], witness))
                return out
            if self.g["snapshot_check"] and product != snap:
                witness = ["replayed_execution_refused"] if apps else ["stale_approval_refused"]
                out.append((f"{label}: product is {product}, approval showed {snap}: StaleOwnerWrite",
                            put((who, kind, snap, target, status, approver, execs + 1, apps, snap_ok, actor_ok)),
                            [], witness))
                return out
            new_product = self._apply(product, kind, target)
            if not (0 <= new_product[1] <= 2):
                out.append((f"{label}: stock out of bounds, InvalidOwnerWrite",
                            put((who, kind, snap, target, status, approver, execs + 1, apps, snap_ok, actor_ok)),
                            [], []))
                return out
            ok_snap = snap_ok and product == snap
            ok_actor = actor_ok and approver == who and who in OWNER_PRINCIPALS and roles[PRINCIPALS.index(who)]
            changed = new_product != product
            out.append((f"{label}: applied in audited transaction, product {product} -> {new_product}",
                        put((who, kind, snap, target, status, approver, execs + 1,
                             min(apps + (1 if changed else 0), 2), ok_snap, ok_actor), new_product),
                        [], ["approved_write_applied"]))
        return out

    def state_violations(self, state):
        bad = []
        for rec in state[3]:
            _who, _k, _s, _t, status, _a, _e, apps, snap_ok, actor_ok = rec
            if apps and status != "approved":
                bad.append("AP1_APPLIED_ONLY_IF_APPROVED")
            if apps and not actor_ok:
                bad.append("AP2_APPLIED_BY_INITIATING_OWNER")
            if apps and not snap_ok:
                bad.append("AP3_APPLIED_MATCHES_SHOWN_SNAPSHOT")
            if apps > 1:
                bad.append("AP4_APPLIED_AT_MOST_ONCE")
            if apps and status in ("rejected", "denied"):
                bad.append("AP5_REFUSED_NEVER_APPLIED")
        return sorted(set(bad))

    def state_witnesses(self, state):
        return []

    def describe(self, state):
        product, roles, _lr, inter, ext, _t = state
        parts = [f"product(price={product[0]},stock={product[1]})",
                 f"O_role={'owner' if roles[0] else 'revoked'}", f"shopper_orders={ext}"]
        for n, r in enumerate(inter):
            parts.append(f"req#{n + 1}({r[0]} {r[1]}->{r[3]} shown={r[2]} {r[4]}"
                         f"{' by ' + r[5] if r[5] else ''} execs={r[6]} applied={r[7]})")
        return "; ".join(parts)


# ----------------------------------------------------------------- output ---

def print_trace(model, title, steps, limit_states=True):
    print(f"    {title} ({len(steps) - 1} steps):")
    for n, (label, state) in enumerate(steps):
        print(f"      {n:>2}. {label}")
        if limit_states:
            print(f"          state: {model.describe(state)}")


def run_model(model, max_states, show_witness_traces):
    result = explore(model, max_states)
    print(f"\n== Model {model.NAME}")
    print(f"  bounds: {model.BOUNDS}")
    print(f"  starting states: {result['initial_states']}")
    print(f"  explored states: {result['states']}  transitions: {result['transitions']}  "
          f"time: {result['seconds']}s  state cap: {max_states}")
    verdicts = {}
    for prop, text in model.PROPERTIES.items():
        if prop in result["violations"]:
            verdicts[prop] = "COUNTEREXAMPLE"
        elif result["truncated"]:
            verdicts[prop] = "INCOMPLETE"
        else:
            verdicts[prop] = "EXHAUSTIVE_BOUNDED_PASS"
        print(f"  {verdicts[prop]:<24} {prop}: {text}")
    missing = [w for w, t in result["witnesses"].items() if t is None]
    print(f"  witnesses reached: {len(model.WITNESSES) - len(missing)}/{len(model.WITNESSES)}"
          + (f"  UNREACHED: {', '.join(missing)}" if missing else ""))
    for prop, steps in result["violations"].items():
        print_trace(model, f"shortest counterexample for {prop}", steps)
    if show_witness_traces:
        for name, steps in result["witnesses"].items():
            if steps:
                print_trace(model, f"witness {name}", steps, limit_states=False)
    result["verdicts"] = verdicts
    result["unreached"] = missing
    return result


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--root", required=True, help="repository root to check")
    parser.add_argument("--model", choices=["all", "checkout", "approval"], default="all")
    parser.add_argument("--max-states", type=int, default=2_000_000)
    parser.add_argument("--deliveries", type=int, choices=[1, 2], default=2,
                        help="approval model: executions per approved call (2 = at-least-once, default)")
    parser.add_argument("--json", help="write a machine-readable result here")
    parser.add_argument("--witness-traces", action="store_true", help="print a trace per witness")
    args = parser.parse_args(argv)

    root = os.path.abspath(args.root)
    if not os.path.isfile(os.path.join(root, "package.json")):
        print(f"usage error: {root} has no package.json", file=sys.stderr)
        return EXIT_USAGE
    source_map = json.load(open(SOURCE_MAP, encoding="utf-8"))
    print("verify-eve-commerce-invariants")
    print(f"  checker {CHECKER_VERSION}, Python {platform.python_version()} ({sys.executable}), "
          "explicit-state BFS, no external solver")
    print(f"  root: {root}")
    print(f"  mapping reviewed at revision {source_map['reviewed_revision']} on {source_map['reviewed_on']}")

    mapping, guards = check_mapping(root, source_map)
    print("\n== Source mapping")
    for f in mapping["files"]:
        state = "fresh" if f["fresh"] else f"DRIFT expected {f['expected'][:12]} actual {f['actual'][:12]}"
        print(f"  {state:<5} sha256 {f['actual'][:16]}  {f['file']}")
    for a in mapping["anchors"]:
        print(f"  {'found' if a['found'] else 'MISSING':<7} {a['id']:<27} {a['file']} :: {a['symbol']}")
    for p in mapping["pins"]:
        print(f"  {'found' if p['found'] else 'MISSING':<7} {p['id']:<27} package.json {p['literal']}")
    off = sorted(k for k, v in guards.items() if not v)
    print(f"  mapping status: {'STALE_MAPPING' if mapping['stale'] else 'FRESH'}"
          + (f"; guards switched off in the model: {', '.join(off)}" if off else ""))

    models = []
    if args.model in ("all", "checkout"):
        models.append(CheckoutModel(guards))
    if args.model in ("all", "approval"):
        models.append(ApprovalModel(guards, args.deliveries))
    results = {m.NAME: run_model(m, args.max_states, args.witness_traces) for m in models}

    any_cex = any(v == "COUNTEREXAMPLE" for r in results.values() for v in r["verdicts"].values())
    incomplete = any(r["truncated"] or r["unreached"] for r in results.values())
    if any_cex:
        status, code = "COUNTEREXAMPLE", EXIT_CEX
    elif mapping["stale"]:
        status, code = "STALE_MAPPING", EXIT_STALE
    elif incomplete:
        status, code = "INCOMPLETE", EXIT_INCOMPLETE
    else:
        status, code = "EXHAUSTIVE_BOUNDED_PASS", EXIT_PASS
    extra = []
    if any_cex and mapping["stale"]:
        extra.append("mapping is STALE: review the drifted symbols before trusting the model")
    if any_cex and incomplete:
        extra.append("exploration also INCOMPLETE")
    violated = sorted(p for r in results.values() for p, v in r["verdicts"].items() if v == "COUNTEREXAMPLE")
    if violated:
        extra.insert(0, "violated: " + ", ".join(violated))
    print(f"\nRESULT: {status}" + (f" ({'; '.join(extra)})" if extra else "") + f"  exit={code}")

    if args.json:
        payload = {
            "status": status, "exit": code, "root": root, "mapping": mapping,
            "models": {name: {"states": r["states"], "transitions": r["transitions"],
                              "initial_states": r["initial_states"], "truncated": r["truncated"],
                              "seconds": r["seconds"], "verdicts": r["verdicts"],
                              "unreached_witnesses": r["unreached"],
                              "counterexamples": {p: [label for label, _s in steps]
                                                  for p, steps in r["violations"].items()}}
                       for name, r in results.items()},
        }
        os.makedirs(os.path.dirname(os.path.abspath(args.json)), exist_ok=True)
        with open(args.json, "w", encoding="utf-8") as handle:
            json.dump(payload, handle, indent=2)
    return code


if __name__ == "__main__":
    sys.exit(main())
