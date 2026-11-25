import { defineEvalConfig } from "eve/evals";

export default defineEvalConfig({
  // LLM-as-judge needs Gateway's DecisionModel. Evals without t.judge() can use Anthropic.
  judge: { model: "typesafe-ai/jev" },
  maxConcurrency: 4,
  timeoutMs: 180_000,
});
