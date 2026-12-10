# Web chat (H05.1 to H05.3)

**Source**:

- `README.md` "Try the buyer flow" step 2, and "The chat runs on `useEveAgent` from `eve/react`" (line 29).
- `app/chat/page.tsx`, `app/en/chat/page.tsx`, `components/shop/web-chat.tsx`.
- `next.config.ts` `withEve` (rewrites `/eve/:path+` to the eve sidecar).
- eve 1.2.0 `EVE_HEALTH_ROUTE_PATH = /eve/v1/health`.

| ID | Request | Literal expected result |
| --- | --- | --- |
| H05.1 | `GET /en/chat` and `GET /chat` (Accept-Language th) | Both 200. `/en/chat` contains `Web chat` and `Type a message`. |
| H05.2 | `GET /eve/v1/health` through Next on port A | 200 JSON with `ok: true` and `status: "ready"`. This proves the rewrite reaches this run's own sidecar on port B. |
| H05.3 | A live chat turn | `NOT_RUN`. It needs a model key, and `.env.example` reserves that for a Captain-approved key. The verifier unsets every model key. |

**Failure control**: if the build is not given `EVE_NEXT_PRODUCTION_PORT`, H05.2 gets HTTP 500 (the proxy hits `ECONNREFUSED` on 127.0.0.1:4274). This was observed while the verifier was being written.

**Maintenance**: update when the chat page copy, the eve route prefix, the eve version or `withEve` options change. Map a live-turn check here once an approved model key and eval budget exist.
