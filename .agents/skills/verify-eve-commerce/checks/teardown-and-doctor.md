# Doctor and teardown (D00, T01)

## D00 doctor

**Source**: `README.md` "Local development" (Node 24, pnpm 12, Docker); `.env.example` (never commit or reuse real keys); `package.json` `engines`.

**Expected**: PASS when all of these hold:

- `docker`, `node` (with `process.features.typescript`, meaning 22.18+ or 23.6+, since repo scripts run `.ts` directly), `pnpm`, `git` and `curl` are on PATH;
- `docker info` succeeds;
- the root `package.json` is named `eve-commerce`;
- the evidence dir is outside the root;
- no `.env`, `.env.local`, `.env.development(.local)`, `.env.production(.local)` or `.env.test(.local)` exists;
- no eve server from this root is running;
- no `.eve/.workflow-data` exists yet;
- dependencies are installed (or install cleanly with `--frozen-lockfile`);
- `postgres:17-alpine` is available.

A Node major that differs from `engines` produces a warning, not a failure. Otherwise the run records `FAIL D00 <reason>` and exits 2.

## T01 teardown

The teardown runs from the EXIT trap, so it also runs after failures and Ctrl-C. Expected result: PASS when all of these hold:

- `pgrep -g <server pgid>` finds nothing (TERM first, then KILL after 15 s);
- ports A and B refuse TCP connections;
- `docker ps -a --filter label=verify-eve-commerce.run=<run>` is empty;
- `.eve/.workflow-data`, which this run created, has been removed.

When T01 fails and every check otherwise passed, the run exits 3.

**Retained**: the evidence dir and its logs. Build outputs (`.next/`, `.output/`, `.eve/builds`) stay, the same as after `pnpm build`.

**Never touched**: other containers (including any compose `postgres` service), other Next or eve processes, other ports, and the user's database.

**Maintenance**: update when the build starts more processes, when eve changes where it keeps local state, or when a new env file convention appears.
