import { defineTool } from "eve/tools";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import { z } from "zod";
import { orderStatuses } from "../db/schema/commerce.ts";
import { createStoreOps, OwnerRequired } from "./store-ops.ts";
import { createDashboard } from "./dashboard.ts";
import { ownerActor, type Principal } from "./identity.ts";
import { ownerApprovalPolicy } from "./approval.ts";
import { ownerApprovalPrompt } from "./approval-copy.ts";
import { operationSchemas, type OperationInputs, type OperationName } from "./store-input.ts";
import { hasOwnerRole } from "./authz.ts";

export function ownerToolsForAuth<T>(auth: { current?: Principal; initiator?: Principal; }, tools: () => T) {
  return ownerActor(auth) ? tools() : null;
}
// eve runs a tool again when its step retries, and callId is unique only
// within a session, so session id + call id names one approved call durably.
export function approvedCallKey(ctx: { session: { id?: string; }; callId?: string; }) {
  if (!ctx.session.id || !ctx.callId) throw new Error("Missing eve session or call id for an owner write");
  return `${ctx.session.id}:${ctx.callId}`;
}
export function createOwnerTools<T extends Record<string, unknown>>(db: NodePgDatabase<T>, invalidate: (ids: string[]) => Promise<void>) {
  const ops = createStoreOps(db);
  const dashboard = createDashboard(db);
  const descriptions: Record<OperationName, string> = {
    "owner-set-price": "Change one product price in THB, range 1 to 100000, at most 90% per call. Read owner-product-lookup first; copy its product snapshot to expected. End any sale first.",
    "owner-set-stock": "Set stock or adjust it by a delta, final stock 0 to 10000. Copy the current product snapshot from owner-product-lookup to expected.",
    "owner-edit-product-copy": "Apply one plain text product field after drafting it in chat. Names max 160 characters, descriptions max 2000. Copy current snapshot to expected.",
    "owner-update-order": "Fulfil a paid demo order, or cancel a new unpaid order and return stock. Read owner-orders first; copy expectedStatus. Never mark an order paid.",
    "owner-create-discount": "Discount one product or category by 1 to 70 percent. Copy ALL current target product snapshots from owner-product-lookup to expectedProducts. No stacking. Label in Thai and English. Campaign stays active until owner-end-discount.",
    "owner-end-discount": "Restore every product in one active campaign to its original compareAt price and clear compareAt. Read owner-product-lookup for campaign ID and every current snapshot first.",
  };
  function write(name: OperationName) {
    const schema: z.ZodType<OperationInputs[OperationName]> = operationSchemas[name];
    return defineTool({
      description: descriptions[name],
      availableInSubagents: false,
      inputSchema: schema,
      approval: {
        request: async ({ session, toolInput }) => ownerApprovalPolicy(session.auth, async (actor) => {
          if (!toolInput) throw new Error("กรุณาอ่านข้อมูลก่อน / Read current values first");
          await ops.perform(actor, name, toolInput, { dryRun: true });
        }),
        prompt: ({ input }) => ownerApprovalPrompt(name, input),
      },
      async execute(input, ctx) {
        const actor = ownerActor(ctx.session.auth);
        if (!actor) throw new OwnerRequired();
        const result = await ops.perform(actor, name, input, { interactionId: approvedCallKey(ctx) });
        await invalidate(result.changedProductIds);
        return result;
      },
    });
  }
  async function readOwner(auth: { current?: Principal; initiator?: Principal; }) {
    const actor = ownerActor(auth);
    if (!actor || !(await hasOwnerRole(db, actor))) throw new OwnerRequired();
  }
  return {
    "owner-sales-summary": defineTool({
      description: "Paid revenue, counts by status and average paid order for today in Asia/Bangkok, or the past 7d / 30d.",
      inputSchema: z.strictObject({ period: z.enum(["today", "7d", "30d"]).default("today") }),
      async execute({ period }, ctx) { await readOwner(ctx.session.auth); return dashboard.salesSummary(period); }
    }),
    "owner-low-stock": defineTool({
      description: "List demo products at or below the stock threshold.", inputSchema: z.strictObject({ threshold: z.number().int().min(0).max(10000).default(5) }),
      async execute({ threshold }, ctx) { await readOwner(ctx.session.auth); return dashboard.lowStock(threshold); }
    }),
    "owner-orders": defineTool({
      description: "Read recent demo orders, optionally filtered by status. Addresses are masked. Use IDs and expectedStatus for updates.", inputSchema: z.strictObject({ status: z.enum(orderStatuses).optional() }),
      async execute({ status }, ctx) { await readOwner(ctx.session.auth); return JSON.parse(JSON.stringify(await dashboard.ownerOrders(status))); }
    }),
    "owner-product-lookup": defineTool({
      description: "Find products by Thai/English name, SKU or ID. Empty query returns all. Returns current price in THB, compareAt, stock and copy for expected snapshots, plus active campaign IDs. Copy only snapshot fields into expected.", inputSchema: z.strictObject({ query: z.string().trim().max(200).default("") }),
      async execute({ query }, ctx) { await readOwner(ctx.session.auth); return JSON.parse(JSON.stringify(await dashboard.productLookup(query))); }
    }),
    "owner-set-price": write("owner-set-price"),
    "owner-set-stock": write("owner-set-stock"),
    "owner-edit-product-copy": write("owner-edit-product-copy"),
    "owner-update-order": write("owner-update-order"),
    "owner-create-discount": write("owner-create-discount"),
    "owner-end-discount": write("owner-end-discount"),
  };
}
