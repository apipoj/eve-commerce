import { defineAgent, defineDynamic } from "eve";
import { anthropicDirectModel } from "@/lib/models/anthropic-direct";
import {
  anthropicDirectConfigured,
  assertLiveGatewayAvailable,
} from "@/lib/environment/gateway";

export default defineAgent({
  tool: false,
  defaultTools: false,
  description:
    "Research public product pages and optionally return a product image or a safe static preview. No sign-in, cart changes, or checkout.",
  model: defineDynamic(() => {
    assertLiveGatewayAvailable();
    return anthropicDirectConfigured() ? anthropicDirectModel() : "meta/muse-spark-1.3";
  }),
  reasoning: "low",
  compaction: { threshold: 0.7 },
});
