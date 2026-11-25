// Live turns prefer direct Anthropic, with Vercel AI Gateway as a fallback.
// Typecheck, tests, and the /chat shell work without a key.
export function liveGatewayConfigured() {
  return anthropicDirectConfigured() || aiGatewayConfigured();
}

export function anthropicDirectConfigured() {
  return Boolean(process.env.ANTHROPIC_API_KEY?.trim());
}

export function aiGatewayConfigured() {
  return Boolean(process.env.AI_GATEWAY_API_KEY?.trim() || process.env.VERCEL_ENV);
}

export function liveGatewayRequiredMessage() {
  return [
    "Live agent turns need ANTHROPIC_API_KEY for direct Claude Sonnet 5.5,",
    "or AI_GATEWAY_API_KEY / Vercel AI Gateway OIDC.",
    "Typecheck, tests, and the /chat UI work without a key.",
    "Do not reuse a model or gateway key already on this machine;",
    "use a Captain-approved key.",
  ].join(" ");
}

export function assertLiveGatewayAvailable() {
  if (!liveGatewayConfigured()) {
    throw new Error(liveGatewayRequiredMessage());
  }
}
