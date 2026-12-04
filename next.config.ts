import type { NextConfig } from "next";
import { withEve } from "eve/next";

const nextConfig: NextConfig = {
  experimental: { authInterrupts: true },
  agentRules: false,
  devIndicators: false,
  async headers() {
    return ["/admin", "/admin/:path*"].map((source) => ({
      source,
      headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
    }));
  },
};

export default withEve(nextConfig);
