import { anthropic } from "eve/models/anthropic";

// Claude API ID for Claude Sonnet 5.5 (no date suffix). Do not use the
// eve/models/anthropic default, which is claude-sonnet-5.
export const anthropicDirectModelId = "claude-sonnet-5-5";
export const anthropicDirectModelLabel = "Claude Sonnet 5.5";

export function anthropicDirectModel() {
  return anthropic(anthropicDirectModelId);
}
