import type { MetadataRoute } from "next";
import { siteIndexable } from "@/lib/environment/indexing";
import { applicationOrigin } from "@/lib/environment/origin";
import { robotsConfig } from "@/lib/storefront/seo";

export default function robots(): MetadataRoute.Robots {
  const config = robotsConfig({ indexable: siteIndexable(), origin: applicationOrigin() });
  const rules = Array.isArray(config.rules) ? config.rules : [config.rules];
  return { ...config, rules: rules.map((rule) => ({ ...rule, userAgent: rule.userAgent ?? "*", disallow: [...(Array.isArray(rule.disallow) ? rule.disallow : rule.disallow ? [rule.disallow] : []), "/admin", "/admin/"] })) };
}
