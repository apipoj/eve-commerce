import type { NextConfig } from "next";
import { withEve } from "eve/next";

const nextConfig: NextConfig = {
  agentRules: false,
  devIndicators: false,
};

export default withEve(nextConfig);
