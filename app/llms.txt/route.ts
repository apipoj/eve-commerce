import { applicationOrigin } from "@/lib/environment/origin";
import { catalogSeedProducts } from "@/lib/catalog/seed-data";
import { searchProducts } from "@/lib/catalog/store";
import { isCatalogCategory } from "@/lib/storefront/catalog-facts";
import { buildLlmsTxt, LLMS_CONTENT_TYPE, type LlmsProduct } from "@/lib/storefront/llms";

export const dynamic = "force-dynamic";

export async function GET() {
  let products: readonly LlmsProduct[] = catalogSeedProducts;
  try {
    const live = (await searchProducts({ limit: 60 })).flatMap((product) =>
      isCatalogCategory(product.category) ? [{ ...product, category: product.category }] : [],
    );
    if (live.length) products = live;
  } catch {
    // Fall back to the seed list if the database is unavailable.
  }
  return new Response(buildLlmsTxt({ origin: applicationOrigin(), products }), {
    headers: {
      "Cache-Control": "no-store",
      "Content-Type": LLMS_CONTENT_TYPE,
    },
  });
}
