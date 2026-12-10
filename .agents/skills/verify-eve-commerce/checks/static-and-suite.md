# Static check and test suite (C02.1, C02.2)

**Source**: `REVIEW.md` section 1 ("Verify checks for this repo: `pnpm typecheck`, `pnpm test`"). `package.json` scripts `typecheck` and `test`.

DB-backed tests skip themselves when `DATABASE_URL` is unset, so this check gives them a database. The guards that do this:

- `lib/commerce/checkout.test.ts:18`: `skip: databaseUrl ? false : "DATABASE_URL is not set"`
- `lib/admin/store-ops.test.ts:19`: same guard, and it also requires host `127.0.0.1`
- `lib/catalog/search.test.ts:51`: same guard

| ID | Command | Literal expected result |
| --- | --- | --- |
| C02.1 | `pnpm typecheck` in the target root | Exit 0. |
| C02.2 | `pnpm test` with `DATABASE_URL` and `DATABASE_URL_UNPOOLED` set to the disposable DB, and no other app secrets exported | Exit 0, and the `node --test` summary lines read `ℹ fail 0`, `ℹ skipped 0`, `ℹ cancelled 0`, `ℹ pass N` with N equal to `ℹ tests N` and greater than 0. There were 222 tests at dcab28c and 230 after apipoj/eve-commerce#7. |

**Why parse the summary**: a run where every DB test skips also exits 0. Checking `skipped 0` proves the commerce, admin and catalog DB suites ran.

**Interaction with later checks**: the suite writes to the same disposable database. Its fixtures add and remove their own rows, and `checkout.test.ts` temporarily sets towel stock to 2. Because of that, the H checks compare database deltas (stock before and after), not seed constants.

**Failure control**: a failing or skipped test fails C02.2. The output names the first five `✖` lines. Note that planted bug B2 (order total ignores quantity) was **not** caught by `pnpm test` at dcab28c. H03.4 catches it (see broken-variant-control.md).

**Evidence**: `typecheck.log`, `test.log`.

**Maintenance**: update when `package.json` `test` changes runner or glob, when a new DB-backed test reads env other than `DATABASE_URL`, or when the summary format of `node --test` changes.
