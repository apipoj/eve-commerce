import type { MetadataRoute } from "next";
import { applicationOrigin } from "@/lib/environment/origin";
import { catalogSeedProducts } from "@/lib/catalog/seed-data";
import { sitemapEntries } from "@/lib/storefront/seo";

// Built from the seed catalog so the sitemap needs no database at build time.
export default function sitemap(): MetadataRoute.Sitemap {
  return sitemapEntries(
    applicationOrigin(),
    catalogSeedProducts.map((product) => product.id),
  );
}
