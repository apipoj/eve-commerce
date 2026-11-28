# Web Chat shopper cost levers

Historical inventory and estimates before the template trim. The subsequent
[tool audit](trim-tools.md) records removed web/browser, watch, profile, and
workstream registrations, retained Agentcard/Personal Info integrations, and
current validation. The tables below remain the original baseline; they do not
describe the current tool list or establish measured post-trim savings.

Scope: `skills-evals`, after the supplied Sonnet 5.5 baseline of 24 runs.
Binding decisions: PLAN section 3 and Opus items 7 to 8; the explicit task authorizes
Linq-only messaging tool exposure. No live evals were run for this change.

## Implemented

- `agent/tools/messaging.ts` returns no tools unless
  `context.channel.kind === "channel:linq"`. Linq keeps the same descriptions,
  schemas, executors, model-output projections, and delivery handlers for
  `send_message`, `react_to_message`, and `share_contact`.
- `agent/channels/eve.ts` serves Web Chat, local terminal/evals, and Vercel
  tooling. These now use assistant replies. The Web Chat component reads text
  parts and first-party cards; it has no native delivery handler for these
  tools. `agent/channels/linq-shopper.ts` consumes their settled results.
  `agent/channels/agentcard.ts` does not consume these messaging tool outputs.
  Its update prompts and the `agentcard-buy` description now direct links into
  the assistant reply, or `send_message.links` when that tool is available.
- Message-style guidance retains its availability condition, names iMessage
  correctly, and explicitly uses assistant replies when the tool is absent.
- `evals/agent/shared.ts` accepts a turn's reply when there is no send-message
  call. When a call exists, it still requires completed, valid, nonempty tool
  delivery; failed or malformed calls cannot hide behind reply text. Legacy
  conversation and shopping evals accept local reply text and URLs while retaining
  native delivery/routing assertions on Linq. The reaction-only case skips with
  a reason on other channels.
- Only `catalog-search` drops `descriptionTh` and `descriptionEn` from outputs.
  Search matching still uses both descriptions. `catalog-get` and
  `catalog-compare` retain them. The default limit stays **8** (maximum 30).

The repository-wide `priceThbSatang` audit found uses in catalog pages, product
comparison, cart arithmetic, and checkout persistence. `lib/chat/tool-cards.ts`
reads formatted `priceThb`, `lineTotalThb`, `subtotalThb`, and order fields from
tool outputs. All price fields and cart/order output shapes are retained here.
Auth, owner checks, payment safety, create-order behavior, dynamic instructions,
and model selection are unchanged.

## Estimates and recommendations

Estimates use `(description characters + compact input JSON Schema characters) / 4`,
rounded, from the checked-out source and installed Eve 1.2.0 / commerce SDK
0.23.2. Zod schemas were expanded with input semantics; custom refinements
without a JSON Schema representation contribute no schema text. Memory estimates
include the slot description Eve prepends. `run_browser` includes Eve's appended
serve-task description and `taskId` property. No credentials or environment file
were inspected to determine conditional availability.

These are source estimates, not provider token counts. They exclude tool names,
wrappers, system/framework instructions, recalled memory, results, and history.
Thai payload estimates especially undercount actual tokenizer usage. Provider
tools can also have billing overhead not represented in their local schema.
The inventory is not a reconciliation of the measured 20,600-token fixed prompt.

| Lever | Est. input tokens saved per step | Risk / recommendation | Implemented |
| --- | ---: | --- | --- |
| Linq-only delivery tools | ~980 on Web Chat | Low; removes an invisible delivery path. Linq unchanged. | Yes |
| Remove descriptions from search output | ~31 to 47 per returned product; ~305 for eight average seed products, on later steps carrying that result | Low; use get/compare for details. Not a fixed-prompt saving. | Yes |
| Remove `agentcard-buy` from catalog-only Web Chat | ~4,600 when configured | Strong next candidate, but changes external-shopping capability and existing eval expectations; review separately. | No |
| Remove web research surface | ~510 with direct Anthropic search, or ~1,055 with gateway Exa, including browser tool when enabled | Changes supported research behavior. Browser removal may also reduce framework context; not counted here. | No |
| Remove profile/workstream tools | ~1,700, plus variable recalled notes | Changes memory behavior; Personal Info can support address reuse. Decide intended product scope first. | No |
| Remove watches | 0 on ordinary Web Chat | Already gated to authenticated Linq direct conversations. | No |
| Trim satang/cart/order fields or replace status output | Not estimated | Keep UI/output contracts and payment flow intact; status formatting already includes Bangkok-local fields. | No |
| Lower search default limit | Result-dependent | Keep eight so comparisons have enough candidates. | No |
| Cart preload in dynamic instructions | No claimed saving | Rejected by binding review; harms prompt caching. | No |
| Haiku 5.5 for browser research / isolated summaries | 0 token reduction by itself | Potential cost-per-token reduction; requires quality evals and separate routing. Main shopper unchanged. | No |

At 3.1 model steps/case, removing ~980 fixed tokens suggests roughly **3,000
fewer input tokens/case** even if step counts stay constant. The six duplicated
send-message/reply trajectories out of 24 suggest another possible saving of
one model step in those cases (~0.25 steps/case, roughly 4,900 fixed input tokens
per case averaged over that mix, after the surface trim). This is a hypothesis,
not a measured improvement or guarantee. The two estimates describe different
effects; search savings depend on how many results enter subsequent prompts.
The user will run the full-variant evals and compare unstubbed cases before
claiming quality, latency, cost, or pass-rate changes.

## Web Chat prompt tool inventory

The following tools are exposed after this patch for a normal top-level shopper
with the corresponding memory scope. `channel:eve` is the Web Chat/local channel;
the Linq-specific authenticator and thread required by watches are absent.
"Candidate" means a possible Haiku 5.5 task after separate routing/evaluation,
not a model setting implemented here. Tool executors themselves are deterministic
code; changing their implementation language/model does not reduce shopper calls.

| Tool | Description est. | Input schema est. | Total est. | Catalog-only fit / cheaper-model assessment |
| --- | ---: | ---: | ---: | --- |
| `catalog-search` | 55 | 90 | 145 | Core; simple retrieval/selection is a Haiku candidate. |
| `catalog-compare` | 24 | 60 | 84 | Core; bounded comparison prose is a Haiku candidate. |
| `catalog-get` | 25 | 47 | 72 | Core; detail summaries are a Haiku candidate. |
| `cart-get` | 28 | 30 | 58 | Core; read-only summaries are a Haiku candidate. |
| `cart-add` | 40 | 64 | 104 | Core mutation; retain shopper routing pending quality/safety evals. |
| `cart-set` | 32 | 64 | 96 | Core mutation; retain shopper routing. |
| `cart-clear` | 23 | 30 | 52 | Core mutation; retain shopper routing. |
| `create-order` | 79 | 74 | 153 | Core consequential flow; retain shopper routing and safeguards. |
| `get-payment-link` | 37 | 46 | 82 | Core payment capability; retain shopper routing. |
| `get-order-status` | 26 | 46 | 72 | Core; read-only status phrasing is a Haiku candidate. |
| `list-my-orders` | 16 | 30 | 45 | Core; bounded list summaries are a Haiku candidate. |
| `ask_question` | 241 | 197 | 438 | Framework interaction tool; keep pending a separate Web Chat UX decision. No independent LLM executor. |
| `web_fetch` | 143 | 135 | 278 | General-assistant/template surface; external page summarization is a Haiku candidate, with untrusted-content safeguards. |
| `web_search` (direct Anthropic) | ~46 | ~40 | ~86 | General-assistant/template surface; provider-native tool for the baseline path. Search-summary routing is a Haiku candidate. |
| `profile__save_memory` | 46 | 30 | 76 | General-assistant/template memory; stable-fact extraction is a Haiku candidate, with privacy constraints. |
| `profile__remove_memory` | 46 | 37 | 83 | General-assistant/template memory; deletion authorization stays with shopper. |
| `personal_info__read` | 71 | 82 | 152 | General form-memory surface; can help address reuse. Read-only field selection is a Haiku candidate. |
| `personal_info__update` | 65 | 322 | 387 | General form-memory surface; do not route sensitive writes without separate validation. |
| `workstreams__find` | 80 | 83 | 163 | Ongoing-work/template surface; retrieval is a Haiku candidate. |
| `workstreams__read` | 79 | 57 | 136 | Ongoing-work/template surface; summarization is a Haiku candidate. |
| `workstreams__save` | 176 | 354 | 530 | Ongoing-work/template surface; note drafting is a Haiku candidate, with provenance and revision checks. |
| `workstreams__forget` | 96 | 81 | 177 | Ongoing-work/template surface; deletion authorization stays with shopper. |
| `eve__task_wait` | 138 | 110 | 248 | Eve task control, offered when task-capable tools exist (e.g. ask_question). No independent LLM executor. |
| `eve__task_cancel` | 77 | 58 | 134 | Eve task control under the same condition. No independent LLM executor. |

Conditional additions / substitutions:

| Tool | Description est. | Input schema est. | Total est. | Availability / recommendation |
| --- | ---: | ---: | ---: | --- |
| `agentcard-buy` | 4,348 | 253 | 4,601 | Both Agentcard keys configured; not channel-gated. External-commerce/template surface with an especially large imported SDK description. Removing it is a stronger catalog-only lever than shortening shopper instructions. No model/routing changes here. |
| `run_browser` | 76 | 73 | 149 | Kernel key configured; not channel-gated. Public research/template surface. Browser worker is the strongest isolated Haiku 5.5 candidate; validate extraction, completion, and untrusted-content handling. |
| `web_search` (gateway Exa) | ~46 | ~585 | ~631 | Replaces the direct Anthropic provider variant for gateway models; not an additional simultaneous tool. |

Already excluded / removed from Web Chat, listed to avoid claiming nonexistent
savings. Sizes describe their Linq definitions (the former Web Chat reaction
definition differed slightly).

| Tool | Description est. | Input schema est. | Total est. | Gate |
| --- | ---: | ---: | ---: | --- |
| `send_message` | 382 | 266 | 648 | Linq only, implemented here. |
| `react_to_message` | 71 | 70 | 141 | Linq only, implemented here. |
| `share_contact` | 144 | 41 | 185 | Linq only, implemented here. |
| `watches-start` | 74 | 193 | 266 | Already requires `linq-message` user auth and an owned matching direct Linq thread. External merchant/USD-watch template surface. |
| `watches-list` | 29 | 30 | 59 | Same existing watch gate. |
| `watches-stop` | 22 | 89 | 111 | Same existing watch gate. |

`browser-agent` has `tool: false`; it is reached through `run_browser`, not a
second shopper tool. Its `inspect_public_page` tool belongs to the worker prompt.
`defaultTools: false` disables Eve's default general-purpose tool bundle on the
shopper. No additional connected tool catalog is configured in this repository.

Source trail: `agent/tools/*.ts`, `agent/memory/*.ts`,
`lib/workstreams/schema.ts`, `lib/shoppers/profile-schema.ts`,
`lib/messaging/{message-delivery,reaction}.ts`, and installed Eve's
`dist/src/{tools/provided,public/memory/file,harness/provider-tools.js,execution/tasks}`.
Eve prepends memory descriptions in `dist/src/memory/definition.js` and adds
task controls in `dist/src/definitions/builtins.js`. Provider schema estimates
come from installed AI SDK tool definitions, instantiated without API calls.

## Validation

- Added offline unit tests executing the authored channel resolver, catalog
  presenters, and legacy delivered-text helper with isolated dependencies.
  They cover Linq add/remove reactions and message parsing, non-Linq exclusion,
  the eight-result search default, description omission/preservation, retained
  price fields, actual product-card parsing, reply fallback, and failed delivery.
- `pnpm typecheck`: passed.
- `pnpm test`: 49 tests passed, including the new outcome, regrade, judge,
  delivery and report checks. Two existing DB-backed tests failed:
  `lib/catalog/search.test.ts` and `lib/commerce/checkout.test.ts`. Confirmed with
  the documented local database URL: sandbox connections to
  `127.0.0.1:54329` fail with `EPERM`. No live evals were run.
- Validation used a temporary launcher to omit Node's env-file flag and block
  environment-file reads by Next/test code. `.env.local` was never opened.
  Tests used `--test-isolation=none` to avoid sandbox subprocess restrictions.
- `pnpm gitleaks`: passed offline against all Git history. A separate offline
  working-tree scan of `evals/ablation/results` also passed. The pre-commit hook
  additionally scans the staged patch. Existing baseline result changes are
  excluded from this commit.
- Outcome checks now distinguish card refusal, catalog boundaries, stock
  alternatives, and payment instructions from keyword echoes. Offline regrading
  uses the same checks and preserves state-dependent gates from the original run.
- No live evals, merge, deployment, or push was performed.
