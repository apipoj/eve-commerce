import { env } from "./env.ts";
import { resolveApplicationOrigin } from "./resolve-origin.ts";

export { originFromHost, resolveApplicationOrigin, type OriginInputs } from "./resolve-origin.ts";

export function applicationOrigin() {
  return resolveApplicationOrigin({
    betterAuthUrl: env.BETTER_AUTH_URL,
    vercelEnv: env.VERCEL_ENV,
    vercelProjectProductionUrl: env.VERCEL_PROJECT_PRODUCTION_URL,
    nodeEnv: env.NODE_ENV,
  });
}

export function betterAuthBaseURL() {
  const fallback = applicationOrigin();
  if (!env.VERCEL_ENV) return fallback;

  const allowedHosts = new Set(
    [
      new URL(fallback).host,
      env.VERCEL_BRANCH_URL,
      env.VERCEL_PROJECT_PRODUCTION_URL,
      env.VERCEL_URL,
    ].filter((hostname): hostname is string => hostname !== undefined),
  );

  return {
    allowedHosts: [...allowedHosts],
    fallback,
    protocol: "https" as const,
  };
}
