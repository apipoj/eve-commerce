// Live turns talk to Vercel AI Gateway. Typecheck, tests, and the /chat
// shell work without a key. On Vercel, AI Gateway can use OIDC instead.
export function liveGatewayConfigured() {
  return Boolean(process.env.AI_GATEWAY_API_KEY?.trim() || process.env.VERCEL_ENV);
}

export function liveGatewayRequiredMessage() {
  return [
    "Live agent turns need AI_GATEWAY_API_KEY in .env.local,",
    "or a Vercel deployment with AI Gateway OIDC.",
    "Typecheck, tests, and the /chat UI work without it.",
    "Do not reuse a model or gateway key already on this machine;",
    "set a Captain-approved key as AI_GATEWAY_API_KEY.",
  ].join(" ");
}

export function assertLiveGatewayAvailable() {
  if (!liveGatewayConfigured()) {
    throw new Error(liveGatewayRequiredMessage());
  }
}
