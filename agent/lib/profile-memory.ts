import {
  defineMemoryProvider,
  type MemoryOperationContext,
  type MemoryProvider,
  type MemoryRecallHandler,
  type MemoryScopeContext,
} from "eve/memory";
import { z } from "zod";
import type { env } from "@/lib/environment/env";
import { isOwnerPrincipal } from "../../lib/admin/identity.ts";

export function resolveProfileMemoryBackend(
  environment: Pick<
    typeof env,
    "BLOB_READ_WRITE_TOKEN" | "BLOB_STORE_ID" | "NODE_ENV" | "VERCEL_ENV"
  >,
) {
  if (environment.NODE_ENV !== "production") {
    return { kind: "automatic" as const };
  }

  if (environment.BLOB_STORE_ID) {
    return {
      kind: "vercel-blob" as const,
      options: { storeId: environment.BLOB_STORE_ID },
    };
  }

  return environment.VERCEL_ENV === undefined && environment.BLOB_READ_WRITE_TOKEN
    ? {
        kind: "vercel-blob" as const,
        options: { token: environment.BLOB_READ_WRITE_TOKEN },
      }
    : { kind: "automatic" as const };
}

export function resolveProfileMemoryScope(context: MemoryScopeContext) {
  if (isOwnerPrincipal(context.session.auth.current ?? context.session.auth.initiator)) return null;
  const caller = context.session.auth.current;
  const workspaceId = z.string().safeParse(caller?.attributes.workspaceId);
  if (caller?.principalType !== "user" || !workspaceId.success) return null;
  // eve's local fileMemory backend is in-process. A fresh ablation session
  // gets an empty partition without needing a model-driven cleanup turn.
  return process.env.NODE_ENV !== "production" && process.env.EVE_ABLATION === "1"
    ? `${workspaceId.data}:ablation:${context.session.id}`
    : workspaceId.data;
}

export function preserveProfileMemoryCancellation(provider: MemoryProvider) {
  // eve recalls memory before each turn, outside the history compaction rewrites.
  return defineMemoryProvider({
    ...provider,
    recall: {
      "turn.started": (context) =>
        recallWithCancellationReason(provider.recall["turn.started"], context),
    },
  });
}

async function recallWithCancellationReason<Context extends MemoryOperationContext>(
  handler: MemoryRecallHandler<Context>,
  context: Context,
) {
  try {
    return await handler(context);
  } catch (error) {
    if (context.abortSignal.aborted) {
      context.abortSignal.throwIfAborted();
    }
    throw error;
  }
}
