import { AsyncLocalStorage } from "node:async_hooks";

// Next's proxy adapter reads AsyncLocalStorage from the global when its modules load, so this
// file must be imported before anything from next/server.
(globalThis as { AsyncLocalStorage?: unknown }).AsyncLocalStorage = AsyncLocalStorage;
