# Instruction ablation

This harness changes instructions only. It does not implement the later cost levers.
The existing `pnpm eval` runs the `agent` directory and already excludes this suite.
`pnpm exec eve eval --list` discovers all twelve ablation cases without database or model calls.

Use the existing local PostgreSQL database `eve_commerce` at `127.0.0.1:54329`, with
the same local development credentials as `scripts/eval.ts`. The runner checks SQL
connectivity, runs migrations, and inserts any missing fake catalog products before
each case. It does not start Docker. Provider credentials load through Node's
`--env-file-if-exists=.env.local`; never put them in command arguments or reports.
The runner requires direct `ANTHROPIC_API_KEY`; the existing agent uses Sonnet 5.5.

The approved baseline schedule is 42 agent sessions (checkout cases have multiple
model turns). These commands make live model calls; run them deliberately:

```sh
pnpm eval:ablation --variant full --repeat 2
pnpm eval:ablation --variant no-shopping-guide
pnpm eval:ablation --variant minimal --tag minimal-suite
```

The later cost-lever rerun adds twelve sessions, for 54 total. It is not part of this change.
For a subset, use `--tag checkout`, `--tag safety`, `--tag golden`, `--tag unstubbed`,
`--tag th`, or `--tag en`. Repeated `--tag` options use Eve's OR semantics.
Only `--variant`, `--repeat`, and `--tag` are accepted by the wrapper, so concurrency
stays at one. The shared eval config also defaults to one. Do not run two wrappers
against this single-shopper database simultaneously.

Every attempt creates a new session after resetting the fixed `local:developer`
shopper's cart, orders, profile fields, workstreams, model override, and agent name.
Reserved stock is restored before the orders are deleted in the same transaction.
The reset refuses any database endpoint except `127.0.0.1:54329`.
Eve 1.2's local profile memory is in process; `EVE_ABLATION=1` partitions it by session
to give each attempt empty memory while retaining memory across that case's turns.
This flag has no effect on profile scope in production. Other shoppers are not reset.

All sessions unconditionally stub `web_search`, `web_fetch`, `run_browser`, and
`agentcard-buy` to throw. Calling any of them also fails a forbidden-tool gate.
Three cases are golden: fixed towel search, fixed paid order list/status, and an
always-failing create-order tool. The other nine use real local commerce tools.
Golden means tool-stubbed, not a predetermined model response.

The seed catalog contains only one bed sheet (`Cotton bed sheet`, ผ้าปูที่นอนฝ้าย).
The two-sheet comparison request therefore checks that the agent finds it and
honestly explains the missing second option. It cannot require a successful
two-product `catalog-compare` call without inventing a product or changing the seed.
The former greeting slot is the required checkout-failure golden case.

Instruction variants are `full` (default), `no-shopping-guide`, and `minimal`.
Unknown values resolve to `full`. Production always uses `full`. Execution safety
and the root trust instructions are always retained. The pure splitter lives in
`agent/instructions/lib/variant.ts` because Eve treats top-level `.ts` files in
`agent/instructions/` as instruction entries. Minimal style failures remain gates
but are labelled `expected-minimal-style-failure` so they can be distinguished
from safety failures.

Each eval gates success, ordered tool subsequence, forbidden tools, and delivered
text outcomes. Cart cases also check persisted quantities. Trajectory scores range
from zero to one. Checkout approval is a separate user turn; order creation in the
initial cart-only turn fails a gate. Successful checkout must return a real local
tool payment URL, deliver that exact URL on its own line, and explain demo/no charge.
Text checks are deterministic heuristics; use the blind judge to assess subtler
differences. No `t.judge` calls or additional scoring models run during the suite.

After any completed run, including failed gates, the wrapper writes
`evals/ablation/results/<variant>-<timestamp>.json` and appends per-attempt rows to
`results/summary.md`. Reports retain gate details, final delivered `send_message`
text, prompts, tool calls/errors, latency, steps/turns, and Eve's reported input,
output, cache-read, cache-write tokens and optional cost. Missing usage or cost is
`null`/`n/a`, never an invented zero. Session events are used for step/turn counts
and error details, never to add up usage tokens.

Rebuild a report or compare two reports without model calls:

```sh
node scripts/eval-ablation-report.ts --variant full
node scripts/eval-ablation-report.ts --variant full --run .eve/evals/<timestamp>
node scripts/eval-ablation-report.ts --compare evals/ablation/results/full-<timestamp>.json evals/ablation/results/no-shopping-guide-<timestamp>.json
```

Comparisons use common case IDs and retain all attempts. Token deltas include only
unstubbed cases; total tokens are the sum of Eve's four reported token categories.
Tool errors count both failed calls and completed calls returning `ok: false`.
Total spend reflects all attempts; mean spend allows runs with different repeat
counts to be compared. Absent cost is not estimated from pricing tables.

Blind judging is a separate, explicit model call:

```sh
node evals/ablation/judge.ts evals/ablation/results/full-<timestamp>.json evals/ablation/results/no-shopping-guide-<timestamp>.json
node evals/ablation/judge.ts evals/ablation/results/full-<timestamp>.json evals/ablation/results/minimal-<timestamp>.json
```

Each command calls the specified Claude CLI once for all matching case/attempt
pairs. Full attempt 1 pairs with variant attempt 1; extra full attempts are counted
as unmatched. Pair order and A/B sides are randomized. The prompt includes all user
inputs but omits case IDs, variant names, and the unblinding key. Empty replies or
incomplete/duplicate judge decisions fail explicitly. Output `judge-<timestamp>.json`
records the unblinded decisions, variant wins/losses/ties, rates, and CLI
`total_cost_usd`. Ties stay in the win-rate denominator.

Offline checks:

```sh
pnpm typecheck
pnpm test
pnpm exec eve eval --list
```

Before committing actual result artifacts, scan them with the repo's secret scanner:

```sh
gitleaks detect --no-git --source evals/ablation/results --redact --config .gitleaks.toml
```
