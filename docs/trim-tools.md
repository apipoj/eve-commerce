# Template tool audit

Scope: branch `trim-template-tools`, based on main `bebb192`. Read
[cost-levers.md](cost-levers.md) first; its inventory and estimates describe the
pre-trim prompt, not measured savings from this change.

Before removing registrations, searched `app/`, `components/`, `lib/chat/`,
`lib/commerce/`, `middleware.ts`, `vercel.json`, and all agent hooks/channels for
tool names and their imported helpers. Followed references across the repository,
including tests, instruction loaders, evals, and scripts. Eve discovers files under
`agent/tools`, `agent/memory`, `agent/channels`, `agent/schedules`, and
`agent/subagents`; deleting those entries removes their registrations.

| Tool / slot | Who references it | Decision |
| --- | --- | --- |
| `watches-start/list/stop` | Only `agent/tools/watches.ts` and legacy eval assertions. Already gated to owned authenticated Linq DMs; no Web Chat/storefront consumer. `agent/schedules/shopping-watches.ts` independently checks watches and sends Linq alerts. | Remove the tools and schedule. Keep `lib/watches` and persisted rows: public-resource parsing is shared with `lib/browser`, and watch helpers have unit tests. Existing watches will no longer be polled. |
| `web_fetch`, `web_search` | Agent tool entries, browser fallback instructions, legacy routing/safety/shopping evals, ablation forbidden names/stubs. No storefront, Web Chat UI, commerce, middleware, or channel caller. | Remove registrations and obsolete positive evals/stubs; keep names as forbidden-tool assertions. |
| `run_browser`, `browser-agent` | Workflow tool opens the worker; the background-reply hook recognizes its task. No storefront or Web Chat tool-card parser consumes it. Linq imports `lib/linq/images`, which uses browser image records and artifacts independently of the worker. | Remove workflow and entire worker directory, including worker-only helpers/hook. Retain the top-level background-reply hook with a generic tool-task helper, and retain Linq artifact delivery and `lib/browser`. |
| `profile` / `profile__*` | Only the file-memory slot, its `agent/lib/profile-memory.ts` helper, memory evals, and the ablation partition test. Not the same as SQL Personal Info. | Remove slot, orphaned agent helper, positive evals, and obsolete per-session file-memory partition test. No stored memory is deleted. |
| `workstreams` / `workstreams__*` | Only agent memory entry, operating-style guidance, legacy evals, and ablation SQL reset. No storefront, chat, channel, or commerce consumer. | Remove slot, guidance, legacy evals, and the now-unneeded workstream deletion from the eval reset. Retain `lib/workstreams` and all database structures/data. |
| `personal_info__read/update` | `app/(authenticated)/context/page.tsx`, `context/actions.ts`, and `context/_components/personal-info-form.tsx` share `lib/shoppers/profile` and its schema with `agent/memory/personal_info.ts`. `app/sign-in/page.tsx` retains Personal Info redirect aliases. The Agentcard tool reads this same saved address for delivery. | Keep the slot, form, store, access checks, and personal-info evals. This is the surviving bridge between the account form and shopper address/name reuse. It recalls nothing automatically. |
| `agentcard-buy` | `agent/channels/agentcard.ts` hosts signed `/agentcard/webhooks` and prompts continuation through the tool. `vercel.json` explicitly routes that API path to Eve. `app/(authenticated)/deployment/page.tsx` has an Agentcard card advertising this webhook; the tool reuses saved Personal Info. | Keep the tool, channel, `agent/lib/agentcard/thread.ts`, and commerce helpers under the instruction to retain existing UI/API integrations. The catalog shopper still forbids using Agentcard for checkout. This keeps a conditional template surface when both keys are set; no claim of the estimated ~4,600-token saving. |

No `vercel.json` cron exists, so removal of the Eve watch schedule leaves no
cron path to fix. Its Agentcard route remains valid and is retained. Web Chat's
`components/shop/web-chat.tsx`, `components/shop/chat-cards.tsx`, and `lib/chat/tool-cards.ts` render first-party catalog/cart/order
results; those contracts, prices, and the eight-result search default remain.

Kept `ask_question`, catalog/cart/order tools, Linq-gated messaging, Linq channel,
root auth/owner hooks and checks, session-owner, payment safety, trust boundary,
and Thai/English language rules. The browser-specific background task detector
became a general tool-task detector so the existing hook and Linq reply references
still work for task-capable tools. No shared `lib/*` files, DB schema, migrations,
or persisted data were deleted or changed.

Removed the browser-worker instruction entry and content together. Kept the
level-one Identity, Language, Trust boundary, Shopping and checkout, and Operating
style sections so the instruction variant splitter continues to work. Operating
style now names the surviving Personal Info tools; general profile/workstream and
web/browser guidance is gone. Execution safety had no removed-tool references and
is unchanged.

Legacy external-shopping evals now exercise catalog recommendations and missing
items. Removed browser/public-web/profile/workstream evals and the synthetic
browser-result conversation case; retained personal-info isolation and secret
handling checks. Ablation sessions install only each case's first-party stubs,
with removed tool names retained in the forbidden list. Both live-eval wrappers
disable Agentcard via empty credential overrides rather than enabling it with
placeholders. Kernel placeholders are gone. The file-memory partition helper and
test are removed because their slot is gone; `EVE_ABLATION` itself remains required
for guarded instruction variants. Remaining Personal Info is SQL-backed and is
already reset for the pinned local eval shopper.

## Validation

- `pnpm typecheck`: passed with `VERCEL=1` so Eve uses its service routing
  configuration during Next route generation. The first plain invocation stopped
  because Eve's local development server exited before reporting its URL.
  `pnpm exec tsc --noEmit -p tsconfig.json` also passed independently.
- `pnpm test`: 49 passed, two DB-backed tests failed with sandbox `EPERM` on
  `127.0.0.1:54329`: `lib/catalog/search.test.ts` (bilingual Postgres search) and
  `lib/commerce/checkout.test.ts` (cart, stock, orders, expired payment links).
  The new hook test executes the authored helper and hook to verify task routing
  survives browser removal, including ignored synchronous/non-tool/missing calls.
  Existing instruction splitter, first-party tool/card contracts, Linq delivery,
  watch/browser helpers, and ablation grading/report tests passed.
- `pnpm exec eve eval --list`: passed; discovers twelve ablation cases and nineteen
  agent cases. No removed positive tool/worker evals remain.
- `pnpm gitleaks`: passed against all Git history. The pre-commit hook scans the
  staged patch as well.
- `git diff --check`: passed. No DB schema or migration changes.

Validation used a temporary launcher outside the repository that strips Node's
`--env-file*` flags, blocks environment-file reads (including Next/test loaders),
and runs tests with `--test-isolation=none` to avoid sandbox subprocess restrictions.
The database URL was the documented local URL. `.env.local` was never opened.
No live evals, build, push, merge, deployment, or data cleanup was performed.

## Live ablation result (one pass, 12 cases, Sonnet 5.5)

Compared with main `bebb192` (same 12 cases, one pass). Results file:
`evals/ablation/results/full-2026-11-28T23-44-42.json`. The old run enabled Agentcard
and Kernel through placeholder credentials in the eval wrapper; this run does not, so
part of the drop is the Agentcard tool (about 4.6k tokens) that a deployment without
Agentcard keys never carries. Two of the 12 gates failed on grader strictness while
the replies were correct (see the PR notes).
