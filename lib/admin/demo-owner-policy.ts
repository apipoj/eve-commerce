import { createHash, timingSafeEqual } from "node:crypto";

export type DemoConfig = { DEMO_OWNER_ENABLED?: string; DEMO_OWNER_ACCESS_CODE?: string; VERCEL_ENV?: string; NODE_ENV?: string; };
export function demoOwnerConfig(config: DemoConfig) {
  const localDev = config.NODE_ENV !== "production" && (config.VERCEL_ENV === undefined || config.VERCEL_ENV === "development");
  const codeRequired = !localDev || Boolean(config.DEMO_OWNER_ACCESS_CODE);
  const enabled = config.DEMO_OWNER_ENABLED === "true" &&
    (localDev || (config.DEMO_OWNER_ACCESS_CODE?.length ?? 0) >= 12);
  return { enabled, codeRequired };
}

export function ownerRoleEnabled(id: string, config: DemoConfig = process.env) {
  return id !== "demo-owner" || demoOwnerConfig(config).enabled;
}

export function demoOwnerSignInStatus(config: DemoConfig, input: { code?: string; origin: string | null; requestUrl: string; trusted: boolean; }) {
  const { enabled, codeRequired } = demoOwnerConfig(config);
  if (!enabled) return 404;
  // better-auth trusted origins (baseURL plus Vercel hosts) decide; request.url
  // can carry a different host name than the browser used (for example in next dev).
  if (!input.origin || !input.trusted) return 403;
  if (codeRequired) {
    const digest = (value: string) => createHash("sha256").update(value).digest();
    if (!timingSafeEqual(digest(input.code ?? ""), digest(config.DEMO_OWNER_ACCESS_CODE ?? ""))) return 401;
  }
  return 200;
}
