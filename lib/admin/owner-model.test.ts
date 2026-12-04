import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import ts from "typescript";
import type { LanguageModel } from "ai";
import { ownerModel } from "../../agent/lib/owner-model.ts";
import { isOwnerPrincipal } from "./identity.ts";

test("owner model removes hosted web search on generate and stream while retaining ask_question", async () => {
  const received: unknown[] = [];
  const model = {
    specificationVersion: "v4" as const, provider: "anthropic.messages", modelId: "test-owner-model", supportedUrls: {},
    doGenerate: async (params: unknown) => { received.push(params); return {} as never; },
    doStream: async (params: unknown) => { received.push(params); return {} as never; },
  };
  const wrapped = ownerModel(model);
  const ask = { type: "function" as const, name: "ask_question", inputSchema: { type: "object" as const } };
  for (const id of ["anthropic.web_search_20250305", "openai.web_search", "gateway.exa_search"] as const) {
    const params = { prompt: [], tools: [{ type: "provider" as const, name: "web_search", id, args: {} }, ask] };
    await wrapped.doGenerate(params);
    await wrapped.doStream(params);
    for (const call of received.splice(0)) assert.deepEqual((call as typeof params).tools, [ask]);
    assert.equal(params.tools.length, 2, "filtering must not mutate a shared request");
  }
  assert.equal(wrapped.modelId, model.modelId);
  assert.equal(wrapped.provider, model.provider);
});

test("agent model selection restricts owners while leaving shopper models unchanged", async () => {
  const original: LanguageModel = "openai/test-model";
  const restricted = { marker: "restricted-owner-model" };
  const exports: { default?: { model: (ctx: unknown) => Promise<unknown>; }; } = {};
  const source = ts.transpileModule(readFileSync(new URL("../../agent/agent.ts", import.meta.url), "utf8"), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
  const deps: Record<string, unknown> = {
    eve: { defineAgent: (value: unknown) => value, defineDynamic: (value: unknown) => value },
    "@/lib/shoppers/model": { getGatewayModel: async () => original },
    "@/agent/lib/principal-scope": { scopeFromPrincipal: () => ({}) },
    "@/lib/admin/identity": { isOwnerPrincipal },
    "./lib/owner-model.ts": { ownerModel: (model: unknown) => { assert.equal(model, original); return restricted; } },
  };
  runInNewContext(source, { exports, require(name: string) { assert.ok(Object.hasOwn(deps, name), name); return deps[name]; } });
  for (const isOwner of [true, false]) {
    const principal = { principalType: "user", principalId: "better-auth:demo-owner", authenticator: isOwner ? "better-auth-owner" : "better-auth", issuer: isOwner ? "eve-commerce-owner" : "eve-commerce", attributes: { role: isOwner ? "owner" : "shopper" } };
    const model = await exports.default!.model({ session: { auth: { current: principal, initiator: principal } } });
    assert.equal(model, isOwner ? restricted : original);
  }
});
