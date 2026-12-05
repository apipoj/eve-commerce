import { serializeJsonLd } from "@/lib/storefront/seo";

/** Renders schema.org data in the page body. `<`, `>` and `&` are escaped before output. */
export function JsonLd({ data }: { data: unknown }) {
  return (
    <script
      dangerouslySetInnerHTML={{ __html: serializeJsonLd(data) }}
      type="application/ld+json"
    />
  );
}
