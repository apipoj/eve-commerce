import type { NextConfig } from "next";
import { withEve } from "eve/next";

const nextConfig: NextConfig = {
  experimental: { authInterrupts: true },
  agentRules: false,
  // Next removes the RSC and prefetch headers and the _rsc parameter before proxy.ts runs unless
  // this is set. Language detection needs them to leave prefetches and RSC fetches alone.
  skipProxyUrlNormalize: true,
  devIndicators: false,
  async headers() {
    return ["/admin", "/admin/:path*"].map((source) => ({
      source,
      headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
    }));
  },
};

export default withEve(nextConfig);
