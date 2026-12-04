import type { NextConfig } from "next";
import { withEve } from "eve/next";

const nextConfig: NextConfig = {
  experimental: { authInterrupts: true },
  agentRules: false,
  devIndicators: false,
};

export default withEve(nextConfig);
