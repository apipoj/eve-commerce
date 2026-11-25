import { eq } from "drizzle-orm";
import type { LanguageModel } from "ai";
import { anthropicDirectModel, anthropicDirectModelLabel } from "@/lib/models/anthropic-direct";
import type { AccessScope } from "@/lib/auth/scope";
import { db } from "@/lib/db";
import { shoppers } from "@/lib/db/schema";
import {
  aiGatewayConfigured,
  anthropicDirectConfigured,
  assertLiveGatewayAvailable,
} from "@/lib/environment/gateway";

const defaultGatewayModel = "openai/gpt-6.1-sol-fast";

export async function getGatewayModel(scope: AccessScope): Promise<LanguageModel> {
  assertLiveGatewayAvailable();
  if (anthropicDirectConfigured()) return anthropicDirectModel();
  return readGatewayModelId(scope);
}

export async function getActiveModelLabel(scope: AccessScope): Promise<string> {
  if (anthropicDirectConfigured()) return anthropicDirectModelLabel;
  if (!aiGatewayConfigured()) return "No live model configured";
  return readGatewayModelId(scope);
}

async function readGatewayModelId(scope: AccessScope) {
  const [shopper] = await db
    .select({ modelId: shoppers.modelId })
    .from(shoppers)
    .where(eq(shoppers.id, scope.userId))
    .limit(1);
  return shopper?.modelId ?? defaultGatewayModel;
}

export async function selectGatewayModel(scope: AccessScope, modelId: string) {
  await db
    .insert(shoppers)
    .values({ id: scope.userId, modelId })
    .onConflictDoUpdate({ target: shoppers.id, set: { modelId } });
}
