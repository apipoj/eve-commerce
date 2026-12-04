import { applicationOrigin } from "@/lib/environment/origin";
import { catalogSeedProducts } from "@/lib/catalog/seed-data";
import { buildLlmsTxt, LLMS_CONTENT_TYPE } from "@/lib/storefront/llms";

export function GET() {
  return new Response(buildLlmsTxt({ origin: applicationOrigin(), products: catalogSeedProducts }), {
    headers: {
      "Cache-Control": "public, s-maxage=3600",
      "Content-Type": LLMS_CONTENT_TYPE,
    },
  });
}
