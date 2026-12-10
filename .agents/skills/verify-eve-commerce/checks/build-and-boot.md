# Production build and boot (C03.1, C03.2)

**Source**:

- `package.json` `build` (`eve build && next build`) and `start` (`next start`).
- `next.config.ts` (`withEve`).
- `lib/environment/resolve-origin.ts:47-55`: a production build refuses a loopback `BETTER_AUTH_URL`.
- `lib/environment/env.ts`: `PAYMENT_LINK_SECRET` has no production default.
- eve 1.2.0 `dist/src/public/next/index.js`: `EVE_NEXT_PRODUCTION_PORT` is read when `next.config` is evaluated, so the `/eve/:path+` rewrite target is baked in at build time.

**Run-time environment** (generated per run, never printed):

| Variable | Value |
| --- | --- |
| `DATABASE_URL`, `DATABASE_URL_UNPOOLED` | the disposable DB |
| `BETTER_AUTH_URL` | `https://verify-eve-commerce.invalid`. The reserved `.invalid` TLD never resolves, and production refuses a loopback origin. |
| `EVE_NEXT_PRODUCTION_PORT` | free loopback port B, set for both build and start |
| `PAYMENT_LINK_SECRET`, `BETTER_AUTH_SECRET` | random 32 bytes (hex) |
| `DEMO_OWNER_ENABLED` | `true` |
| `DEMO_OWNER_ACCESS_CODE` | random `vec-<24 hex>` |
| `NEXT_TELEMETRY_DISABLED` | `1` |

These are unset: every model, Linq, Agentcard, Kernel and Blob key; `INDEXABLE`; `EVEY_LOCAL_PHONE_AUTH`; all `VERCEL*` variables.

| ID | Command | Literal expected result |
| --- | --- | --- |
| C03.1 | `pnpm build` in the target root. `.next` and `.output` are removed first unless `--no-clean` is passed. | Exit 0. |
| C03.2 | `node node_modules/next/dist/bin/next start --hostname 127.0.0.1 --port A` in its own process group (`set -m`) | Within 90 s, `GET /api/catalog?q=towel` returns 200 and `GET /eve/v1/health` (through Next on port A) returns a body containing `"status":"ready"`. |

**Why both readiness signals**: a 200 from `/robots.txt` only shows that Next answers. The catalog route needs the database, and the health route needs the eve sidecar on port B. Without `EVE_NEXT_PRODUCTION_PORT` at build time, the probe in development showed Next proxying to 127.0.0.1:4274 (`ECONNREFUSED`, HTTP 500), or into another eve app on that port.

**Failure control**: a build error fails C03.1. The server boot and every H check are then recorded as `NOT_RUN` (blocked by C03.1).

**Evidence**: `build.log`, `server.log`.

**Cleanup**: see T01.

**Maintenance**: update when `next.config.ts`, the eve version, the build script, the origin rules in `lib/environment/` or the required production env change.
