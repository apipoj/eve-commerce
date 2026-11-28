import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { runInNewContext } from "node:vm";
import ts from "typescript";
import { z } from "zod";
import { catalogSeedProducts, catalogCategories } from "../catalog/seed-data.ts";
import { formatThb } from "../catalog/money.ts";
import * as delivery from "../messaging/message-delivery.ts";
import * as reaction from "../messaging/reaction.ts";
import { productsFromTools } from "./tool-cards.ts";

// Exercise the authored resolvers and tool executors without loading server
// configuration, databases, channel transports, or model providers.
function loadModule<T>(path: string, imports: Record<string, unknown>): T {
  const filename = new URL(path, import.meta.url);
  const source = ts.transpileModule(readFileSync(filename, "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  const exports = {};
  runInNewContext(source, {
    exports,
    require(name: string) {
      assert.ok(Object.hasOwn(imports, name), `Unexpected dependency: ${name}`);
      return imports[name];
    },
  }, { filename: filename.pathname });
  return exports as T;
}

type Tool = {
  inputSchema: z.ZodType;
  execute: (input: never) => unknown;
  toModelOutput: () => unknown;
};
const toolDefinitions = {
  defineDynamic: (resolve: unknown) => resolve,
  defineTool: (definition: unknown) => definition,
  toolOutput: { text: (text: string) => text },
};

const messaging = loadModule<{
  default: (ctx: { channel: { kind: string } }) => Record<string, Tool> | null;
}>("../../agent/tools/messaging.ts", {
  "eve/tools": toolDefinitions,
  "eve/context": { defineState: () => ({}) },
  zod: { z },
  "@/lib/messaging/message-delivery": delivery,
  "@/lib/messaging/reaction": reaction,
  "@/lib/linq/transport": {},
  "@/agent/lib/principal-scope": {},
  "@/lib/linq/sign-in": {},
  "@/lib/auth/installation-secrets": {},
  "@/lib/messaging/contact-card": {},
  "@/lib/shoppers/agent-name": {},
  "@/lib/environment/env": {},
});

test("native delivery tools are absent outside the Linq channel", () => {
  for (const kind of ["channel:eve", "channel:agentcard", "channel:local", "channel:unknown"]) {
    assert.equal(messaging.default({ channel: { kind } }), null);
  }
});

test("Linq retains all three delivery tools and message/reaction contracts", () => {
  const tools = messaging.default({ channel: { kind: "channel:linq" } });
  assert.ok(tools);
  assert.deepEqual(Object.keys(tools).sort(), ["react_to_message", "send_message", "share_contact"]);
  const message = { kind: "message", text: "Ready", replyTo: { kind: "current" } };
  assert.deepEqual(tools.send_message!.execute(tools.send_message!.inputSchema.parse(message) as never), message);
  assert.match(String(tools.send_message!.toModelOutput()), /Do not repeat/);
  for (const operation of ["add", "remove"]) {
    const input = { operation, type: "heart" };
    assert.deepEqual(tools.react_to_message!.execute(tools.react_to_message!.inputSchema.parse(input) as never), input);
  }
  assert.equal(tools.share_contact!.inputSchema.safeParse({ text: "Hello" }).success, true);
});

test("search drops only descriptions and keeps eight results usable by product cards", async () => {
  const products = catalogSeedProducts.slice(0, 8);
  let searchLimit: unknown;
  const catalog = loadModule<Record<string, Tool>>("../../agent/tools/catalog.ts", {
    "eve/tools": toolDefinitions,
    zod: { z },
    "@/lib/catalog/compare": { compareProducts: async () => ({ ok: true, missing: [], products }) },
    "@/lib/catalog/money": { formatThb },
    "@/lib/catalog/seed-data": { catalogCategories },
    "@/lib/catalog/store": {
      searchProducts: async ({ limit }: { limit: number }) => { searchLimit = limit; return products; },
      getProductById: async () => products[0],
    },
  });
  const search = catalog.catalog_search!;
  const result = await search.execute(search.inputSchema.parse({}) as never) as { products: Record<string, unknown>[] };
  assert.equal(searchLimit, 8);
  assert.equal(result.products.length, 8);
  for (const [index, summary] of result.products.entries()) {
    const product = products[index]!;
    assert.equal(Object.hasOwn(summary, "descriptionTh"), false);
    assert.equal(Object.hasOwn(summary, "descriptionEn"), false);
    assert.deepEqual(Object.keys(summary).sort(), ["category", "id", "nameEn", "nameTh", "priceThb", "priceThbSatang", "sku", "stock"]);
    assert.equal(summary.priceThb, formatThb(product.priceThbSatang));
    assert.equal(summary.priceThbSatang, product.priceThbSatang);
  }
  const cards = productsFromTools([{ type: "tool", name: "catalog-search", state: "complete", output: result }]);
  assert.equal(cards.length, 8);
  assert.equal(cards[0]?.priceThb, formatThb(products[0]!.priceThbSatang));
  const get = await catalog.catalog_get!.execute({ productId: products[0]!.id } as never) as { product: Record<string, unknown> };
  const compare = await catalog.catalog_compare!.execute({ productIds: products.slice(0, 2).map((p) => p.id) } as never) as { products: Record<string, unknown>[] };
  for (const full of [get.product, ...compare.products]) {
    assert.equal(typeof full.descriptionTh, "string");
    assert.equal(typeof full.descriptionEn, "string");
    assert.ok(String(full.descriptionTh).length > 0);
    assert.ok(String(full.descriptionEn).length > 0);
  }
});

test("legacy delivered-text helper accepts replies and still validates tool delivery", async () => {
  const { requireDeliveredText } = loadModule<{
    requireDeliveredText: (t: unknown, turn: unknown) => Promise<string>;
  }>("../../evals/agent/shared.ts", {
    "eve/evals/expect": { equals: (value: unknown) => value },
    zod: { z },
    "@/lib/messaging/message-delivery": delivery,
  });
  const t = { require: async (ok: boolean) => { assert.equal(ok, true); } };
  assert.equal(await requireDeliveredText(t, { reply: " Ready ", toolCalls: [] }), "Ready");
  await assert.rejects(requireDeliveredText(t, { reply: " ", toolCalls: [] }));
  const turn = {
    reply: "Do not use this fallback",
    toolCalls: [{ name: "send_message" }],
    requireToolCall(name: string, options: unknown) {
      assert.equal(name, "send_message");
      assert.equal(JSON.stringify(options), '{"status":"completed"}');
      return { input: { kind: "message", text: "Delivered" } };
    },
  };
  assert.equal(await requireDeliveredText(t, turn), "Delivered");
  await assert.rejects(requireDeliveredText(t, {
    ...turn, requireToolCall: () => ({ input: { kind: "message" } }),
  }));
  await assert.rejects(requireDeliveredText(t, {
    ...turn, requireToolCall: () => { throw new Error("delivery failed"); },
  }), /delivery failed/);
});

test("legacy message checks require native routing only for Linq and preserve reply content locally", async () => {
  const { isLinqTurn, requireMessage } = loadModule<{
    isLinqTurn: (turn: unknown) => boolean;
    requireMessage: (t: unknown, turn: unknown, options?: unknown) => Promise<string>;
  }>("../../evals/agent/shared.ts", {
    "eve/evals/expect": { equals: (value: unknown) => value },
    zod: { z },
    "@/lib/messaging/message-delivery": delivery,
  });
  const t = { require: async (ok: boolean) => { assert.equal(ok, true); } };
  const local = { events: [{ type: "delivery.admitted", data: { source: { channel: "eve" } } }],
    reply: "23", toolCalls: [], calledTool: () => { assert.fail("Native tools must not be required on Web Chat/local"); } };
  assert.equal(isLinqTurn(local), false);
  assert.equal(await requireMessage(t, local), "23");
  await assert.rejects(requireMessage(t, { ...local, reply: " " }));
  for (const channel of ["linq", "linq-shopper", "channel:linq"]) {
    const options = { count: 1, status: "completed", input: () => true };
    let checked = false;
    const linq = { ...local, events: [{ type: "delivery.admitted", data: { source: { channel } } }],
      toolCalls: [{ name: "send_message" }],
      calledTool(name: string, actual: unknown) {
        assert.equal(name, "send_message");
        assert.equal(actual, options);
        checked = true;
      },
      requireToolCall: () => ({ input: { kind: "message", text: "Native answer" } }),
    };
    assert.equal(isLinqTurn(linq), true);
    assert.equal(await requireMessage(t, linq, options), "Native answer");
    assert.equal(checked, true);
  }
});

test("background reply hook keeps task routing for tools and ignores synchronous or non-tool calls", () => {
  type Event = { data: { callId: string; taskId?: string } };
  type View = Record<string, { kind: string; name: string }>;
  const { startedBackgroundTaskId } = loadModule<{
    startedBackgroundTaskId: (event: Event, view: View) => string | undefined;
  }>("../../agent/lib/background-task.ts", {
    "eve/events": { call: (view: View, id: string) => view[id] },
  });
  const registered: { taskId: string; auth: unknown }[] = [];
  const hook = loadModule<{ default: { events: {
    "call.started": (event: Event, context: { view: View; session: { auth: unknown } }) => void;
  } } }>("../../agent/hooks/background-reply-target.ts", {
    "eve/hooks": { defineHook: (definition: unknown) => definition },
    "@/agent/lib/background-task": { startedBackgroundTaskId },
    "@/agent/lib/reply-targets": {
      registerBackgroundReplyTarget: (taskId: string, auth: unknown) => registered.push({ taskId, auth }),
    },
  }).default;
  const auth = { current: { principalId: "shopper" } };
  const context = { session: { auth }, view: {
    question: { kind: "tool", name: "ask_question" },
    control: { kind: "control", name: "eve__task_wait" },
  } };
  hook.events["call.started"]({ data: { callId: "question", taskId: "task_question" } }, context);
  hook.events["call.started"]({ data: { callId: "question" } }, context);
  hook.events["call.started"]({ data: { callId: "control", taskId: "task_control" } }, context);
  hook.events["call.started"]({ data: { callId: "missing", taskId: "task_missing" } }, context);
  assert.deepEqual(registered, [{ taskId: "task_question", auth }]);
});
