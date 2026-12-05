import type { MetadataRoute } from "next";
import { siteIndexable } from "@/lib/environment/indexing";
import { applicationOrigin } from "@/lib/environment/origin";
import { robotsConfig } from "@/lib/storefront/seo";

export default function robots(): MetadataRoute.Robots {
  return robotsConfig({ indexable: siteIndexable(), origin: applicationOrigin() });
}
