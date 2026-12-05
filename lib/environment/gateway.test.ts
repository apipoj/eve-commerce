import assert from "node:assert/strict";
import test from "node:test";
import { aiGatewayConfigured, anthropicDirectConfigured, liveGatewayConfigured } from "./gateway.ts";

function withEnv(values: Record<string, string | undefined>, run: () => void) {
  const saved = Object.fromEntries(Object.keys(values).map((key) => [key, process.env[key]]));
  try {
    for (const [key, value] of Object.entries(values)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
    run();
  } finally {
    for (const [key, value] of Object.entries(saved)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  }
}

test("a set ANTHROPIC_API_KEY selects the direct Anthropic path", () => {
  withEnv({ ANTHROPIC_API_KEY: "test-placeholder", AI_GATEWAY_API_KEY: undefined, VERCEL_ENV: "preview" }, () => {
    assert.equal(anthropicDirectConfigured(), true);
    assert.equal(liveGatewayConfigured(), true);
  });
});

test("a blank or missing ANTHROPIC_API_KEY falls back to AI Gateway", () => {
  withEnv({ ANTHROPIC_API_KEY: "   ", AI_GATEWAY_API_KEY: undefined, VERCEL_ENV: "preview" }, () => {
    assert.equal(anthropicDirectConfigured(), false);
    assert.equal(aiGatewayConfigured(), true);
  });
  withEnv({ ANTHROPIC_API_KEY: undefined, AI_GATEWAY_API_KEY: undefined, VERCEL_ENV: undefined }, () => {
    assert.equal(liveGatewayConfigured(), false);
  });
});
