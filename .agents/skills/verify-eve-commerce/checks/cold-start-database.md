# Cold-start database (C01.1 to C01.3)

**Source**: `README.md` "Local development" (lines 58 to 75: `pnpm db:up`, `pnpm db:migrate`, `pnpm db:seed`) and "Scripts" (line 89: "Seed the 30 sample products"); `compose.yaml` (Postgres 17, database `eve_commerce`); `scripts/db-migrate.ts`; `scripts/seed-catalog.ts`.

**Entry point**: runner phase "Disposable Postgres" and "Migrations and seed from an empty database".

**Isolation**: the runner does not use `pnpm db:up`. That would reuse `compose.yaml`'s fixed port 54329 and named volume. Instead it runs:

```sh
docker run -d --rm --name vec-<run> --label verify-eve-commerce.run=<run> \
  --tmpfs /var/lib/postgresql/data:rw -e POSTGRES_DB=eve_commerce \
  -e POSTGRES_USER=postgres -e POSTGRES_PASSWORD=postgres -p 127.0.0.1::5432 postgres:17-alpine
```

| ID | Command | Literal expected result |
| --- | --- | --- |
| C01.1 | `docker exec vec-<run> psql -h 127.0.0.1 ... -c 'select 1'` plus a TCP connect to the published port, polled for up to 60 s | Both succeed. `-h 127.0.0.1` matters because the image's init server listens only on the unix socket, so a socket ping can succeed before the real server is up. |
| C01.2 | `pnpm db:migrate` with `DATABASE_URL_UNPOOLED` set to the disposable DB, then SQL | `count(*) from drizzle.__drizzle_migrations` equals `entries.length` of `migrations/postgres/meta/_journal.json` (5 at dcab28c, 6 after apipoj/eve-commerce#7). The 7 tables `products, cart_items, orders, order_items, owner_audit_log, discounts, auth_user` exist, and so does the column `auth_user.role` (migration 0003). The partial unique index `owner_audit_log_interaction_id_key` on `owner_audit_log (interaction_id) WHERE interaction_id IS NOT NULL` exists (migration 0005), so one approved owner call applies at most once. |
| C01.3 | `pnpm db:seed`, then SQL | `count(*) from products` equals `catalogSeedProducts.length` from `lib/catalog/seed-data.ts` (30). The row for `cotton-bath-towel` is `HG-001|19900`. |

**Failure control**: a missing migration or a broken seed fails C01.2 or C01.3. Every later check then fails as well, because they read seeded rows.

**Evidence**: `migrate.log`, `seed.log`, and the `C01.*` rows in `results.tsv`.

**Cleanup**: the container is `--rm`, and teardown runs `docker rm -f` on it by label (see T01).

**Maintenance**: update when a migration adds or renames one of the 7 tables, when the seed product IDs or prices change, or when `compose.yaml` changes the Postgres major version.
