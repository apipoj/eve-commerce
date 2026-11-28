# Project layout

The setup app and eve agent share one package and deployment. Keep each entry
point close to its framework, and put shared product logic in `lib/`.

| Directory              | Owns                                                                                   |
| ---------------------- | -------------------------------------------------------------------------------------- |
| `app/`                 | Next.js routes, server actions, and UI used by one route                               |
| `components/`          | UI reused across routes                                                                |
| `app/styles/`          | Color tokens, typography, and base Tailwind styles                                     |
| `agent/`               | eve channels, tools, instructions, and hooks                                |
| `lib/`                 | Domain operations and types for auth, commerce, shoppers, watches, and browser records |
| `lib/db/`              | The PostgreSQL client and Drizzle table definitions                                    |
| `migrations/postgres/` | SQL generated from `lib/db/schema.ts`                                                  |
| `evals/`               | Agent behavior and integration checks                                                  |

The setup UI uses ui-sdk React primitives and Tailwind. Read the component
references in `node_modules/@ui-sdk/react/docs/llms.txt` before changing a
control. Theme choices persist in the browser; edit `app/styles/tokens.css`
to change either palette.

## Where to make changes

- **Shopping:** `agent/tools/catalog.ts`, `cart.ts`, and `orders.ts` expose the
  first-party THB catalog and demo checkout backed by `lib/catalog/` and
  `lib/commerce/`. The optional Agentcard tool/webhook remain for the existing
  deployment UI integration; catalog instructions prohibit external checkout.
- **Retained watch data:** `lib/watches/` retains its tested public-page parsing
  and storage helpers. Watch tools and the polling schedule have been removed;
  persisted watches are no longer checked. No table or data was deleted.
- **Messaging:** `lib/linq/` owns Linq API calls. The channel in `agent/channels/`
  authenticates incoming messages and delivers replies from eve.
- **Shopper data:** `lib/shoppers/` owns profile and model operations shared by
  the setup app and the agent. Use `lib/auth/next.ts` to authorize a Next.js
  request. Agent entry points resolve the shopper from eve's authenticated caller.
- **Retained browser records:** `lib/browser/` parses public responses and stores
  private image references still consumed by Linq artifact delivery. The browser
  worker and public web search/fetch tools have been removed.
- **Memory:** SQL-backed Personal Info remains shared with the Context form and
  address reuse. General profile file-memory and workstream registrations are
  removed; their stored data and shared libraries remain. See [the tool audit](trim-tools.md).

Keep Next.js request handling out of modules the agent imports. Keep database
access out of client components. The setup app and the agent call domain
operations directly; they do not call each other through an internal API.
