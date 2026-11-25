"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { selectGatewayModel } from "@/lib/shoppers/model";
import { requireRequestScope } from "@/lib/auth/next";
import { aiGatewayConfigured, anthropicDirectConfigured } from "@/lib/environment/gateway";

export async function updateGatewayModel(modelId: string) {
  const scope = await requireRequestScope();
  if (anthropicDirectConfigured() || !aiGatewayConfigured()) {
    throw new Error("Model selection is only available when using AI Gateway.");
  }
  const selected = z.string().trim().min(1).max(300).parse(modelId);
  await selectGatewayModel(scope, selected);
  revalidatePath("/settings");
}
