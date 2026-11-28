// Local PG only. Load provider credentials with Node's --env-file flag.
import { spawnSync } from "node:child_process";
import { readdir } from "node:fs/promises";
import { instructionsVariant } from "../agent/instructions/lib/variant.ts";
import { localPool } from "../evals/ablation/local-state.ts";
import { buildReport, newestRun, writeReport } from "./eval-ablation-report.ts";

async function main() {
  const args = process.argv.slice(2);
  let value = "full";
  const forwarded: string[] = [];
  for (let index = 0; index < args.length; index++) {
    const arg = args[index];
    const next = args[++index];
    if (!next) throw new Error(`${arg} requires a value.`);
    if (arg === "--variant") value = next;
    else if (arg === "--repeat" && /^[1-9]\d*$/u.test(next)) forwarded.push(arg, next);
    else if (arg === "--tag") forwarded.push(arg, next);
    else throw new Error("Usage: pnpm eval:ablation [--variant full|no-shopping-guide|minimal] [--repeat N] [--tag T]");
  }
  // This wrapper explicitly enables the guarded non-production ablation run.
  const variant = instructionsVariant(value, "development", "1");
  const localDatabaseUrl = "postgresql://postgres:postgres@127.0.0.1:54329/eve_commerce";
  const unreachable = "http://127.0.0.1:9";
  const env: NodeJS.ProcessEnv = {
    ...process.env,
    AGENTCARD_CLIENT_ID: "unused-by-evals",
    AGENTCARD_CLIENT_SECRET: "unused-by-evals",
    BETTER_AUTH_URL: unreachable,
    DATABASE_URL: localDatabaseUrl,
    DATABASE_URL_UNPOOLED: localDatabaseUrl,
    KERNEL_API_KEY: "unused-by-evals",
    KERNEL_BASE_URL: unreachable,
    NODE_ENV: "development",
    EVE_ABLATION: "1",
    EVE_INSTRUCTIONS_VARIANT: variant,
  };
  // Prevent auto-selected cloud file-memory backends in an inherited Vercel shell.
  delete (env as NodeJS.ProcessEnv).VERCEL;
  delete (env as NodeJS.ProcessEnv).VERCEL_ENV;
  process.env.DATABASE_URL = localDatabaseUrl;
  const pool = localPool();
  try { await pool.query("SELECT 1"); }
  catch { throw new Error("Postgres is not answering at 127.0.0.1:54329 (database eve_commerce). Start the local PostgreSQL instance before running eval:ablation. This script does not start Docker."); }
  finally { await pool.end(); }
  if (!env.ANTHROPIC_API_KEY) throw new Error("ANTHROPIC_API_KEY is required; load it via node --env-file-if-exists=.env.local (pnpm eval:ablation does this).");
  const migrate = spawnSync("pnpm", ["db:migrate"], { env, stdio: "inherit" });
  if (migrate.status !== 0) throw new Error("pnpm db:migrate failed; evals were not started.");
  const previous = new Set(await readdir(".eve/evals").catch((error: NodeJS.ErrnoException) => {
    if (error.code === "ENOENT") return [];
    throw error;
  }));
  const result = spawnSync("pnpm", ["exec", "eve", "eval", "ablation", "--json", "--max-concurrency", "1", ...forwarded], { env, stdio: "inherit" });
  // Failed gates still have valuable artifacts. A startup failure must never
  // silently relabel an older run as this variant.
  const run = await newestRun().catch(() => undefined);
  if (run && !previous.has(run.split("/").at(-1)!)) {
    console.log(`Wrote ${await writeReport(await buildReport(run, variant))}`);
  } else {
    console.error("No new ablation artifacts were produced; no report written.");
    if (result.status === 0) throw new Error("Eve returned success without a new ablation artifact directory.");
  }
  process.exitCode = result.status ?? 1;
}

main().catch((error: Error) => { console.error(error.message); process.exitCode = 1; });
