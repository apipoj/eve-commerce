import { env } from "@/lib/environment/env";
import { parseIndexableFlag } from "@/lib/storefront/seo";

/** True only when INDEXABLE is "1" or "true". Default off keeps the demo out of search results. */
export function siteIndexable() {
  return parseIndexableFlag(env.INDEXABLE);
}
