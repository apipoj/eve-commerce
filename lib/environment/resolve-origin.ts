export type OriginInputs = {
  betterAuthUrl?: string;
  vercelEnv?: "production" | "preview" | "development";
  vercelProjectProductionUrl?: string;
  nodeEnv?: string;
};

function isLoopbackHost(hostname: string): boolean {
  return hostname === "localhost" || hostname === "127.0.0.1" || hostname === "[::1]" || hostname === "::1";
}

function isLoopbackOrigin(origin: string): boolean {
  try {
    return isLoopbackHost(new URL(origin).hostname);
  } catch {
    return true;
  }
}

/** Turn a hostname or absolute URL into an https origin. */
export function originFromHost(hostOrUrl: string): string {
  const value = hostOrUrl.trim();
  if (value.startsWith("http://") || value.startsWith("https://")) {
    return new URL(value).origin;
  }
  return new URL(`https://${value}`).origin;
}

/**
 * Public site origin for canonical, sitemap, robots, JSON-LD, llms.txt and the catalog API.
 * Reads BETTER_AUTH_URL first, then VERCEL_PROJECT_PRODUCTION_URL.
 * Production never returns a localhost or 127.0.0.1 origin.
 * Development keeps a loopback default when those are unset.
 */
export function resolveApplicationOrigin({
  betterAuthUrl,
  vercelEnv,
  vercelProjectProductionUrl,
  nodeEnv = "production",
}: OriginInputs): string {
  const fromAuth = betterAuthUrl ? new URL(betterAuthUrl).origin : undefined;
  const fromVercel = vercelProjectProductionUrl
    ? originFromHost(vercelProjectProductionUrl)
    : undefined;
  const production =
    vercelEnv === "production" ||
    (nodeEnv === "production" && vercelEnv !== "preview" && vercelEnv !== "development");

  if (production) {
    if (fromAuth && !isLoopbackOrigin(fromAuth)) return fromAuth;
    if (fromVercel && !isLoopbackOrigin(fromVercel)) return fromVercel;
    throw new Error(
      "The application origin is unavailable for a production build. Set BETTER_AUTH_URL to the public HTTPS origin, or expose VERCEL_PROJECT_PRODUCTION_URL.",
    );
  }

  if (fromAuth) return fromAuth;
  if (fromVercel && !isLoopbackOrigin(fromVercel)) return fromVercel;
  return "http://127.0.0.1:3000";
}
