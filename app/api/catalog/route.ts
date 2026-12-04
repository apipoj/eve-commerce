import { applicationOrigin } from "@/lib/environment/origin";
import { searchProducts } from "@/lib/catalog/store";
import {
  CATALOG_MAX_RESULTS,
  CATALOG_RESPONSE_HEADERS,
  catalogPayload,
  parseCatalogQuery,
} from "@/lib/storefront/catalog-api";

export const dynamic = "force-dynamic";

// Read-only demo catalog for shopping agents. GET only, no cookies, no writes.
export async function GET(request: Request) {
  const parsed = parseCatalogQuery(new URL(request.url).searchParams);
  if (!parsed.ok) {
    return Response.json({ demo: true, error: parsed.error }, { status: 400, headers: CATALOG_RESPONSE_HEADERS });
  }

  try {
    const products = await searchProducts({
      category: parsed.value.category,
      query: parsed.value.q ?? "",
      limit: CATALOG_MAX_RESULTS,
    });
    return Response.json(catalogPayload(products, applicationOrigin(), parsed.value), {
      headers: CATALOG_RESPONSE_HEADERS,
    });
  } catch {
    return Response.json(
      { demo: true, error: "The demo catalog is unavailable. Try again shortly." },
      { status: 503, headers: { "Cache-Control": "no-store", "X-Robots-Tag": "noindex" } },
    );
  }
}
