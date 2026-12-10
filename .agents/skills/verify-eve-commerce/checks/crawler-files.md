# Crawler files (H06.1 to H06.3)

**Source**:

- `README.md` line 99: sitemap lists 80 entries with alternates; indexing stays off unless `INDEXABLE` is set.
- `app/llms.txt/route.ts`, `lib/storefront/llms.ts`.
- `app/robots.ts`, `lib/storefront/seo.ts` (`robotsConfig`, `sitemapEntries`, lines 161 to 190).
- `.env.example`: `BETTER_AUTH_URL` is the public origin used by llms.txt, the sitemap and robots.

| ID | Request | Literal expected result |
| --- | --- | --- |
| H06.1 | `GET /llms.txt` | 200, `content-type` text/markdown. The body starts `# Eve Commerce (demo store)`, contains `https://verify-eve-commerce.invalid/api/catalog`, and contains no `127.0.0.1` or `localhost`. |
| H06.2 | `GET /robots.txt` | 200, contains `User-Agent: *` and `Disallow: /`. `INDEXABLE` is unset for the run. |
| H06.3 | `GET /sitemap.xml` | 200, exactly 80 `<url>` entries: (shop, about, 8 categories, 30 products) times 2 locales. URLs use the configured origin. |

**Failure control**: a loopback origin leaking into a production build, accidental indexing, or a changed sitemap size each fail one ID.

**Maintenance**: update when the catalog size, the categories, the sitemap pages, the llms.txt copy or the indexing rule change.
