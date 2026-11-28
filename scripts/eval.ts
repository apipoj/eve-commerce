// Runs the agent eval suite against the local Docker Compose database.
//
//   pnpm eval                 # every case
//   pnpm eval --tag shopping  # one family
//
// Catalog shopping is stubbed and the deferred Agentcard integration is
// disabled, so evals never reach a real store. Model calls
// need ANTHROPIC_API_KEY or AI_GATEWAY_API_KEY / Vercel AI Gateway OIDC.
// Cases that call t.judge() still need Gateway for the typesafe-ai/jev judge.
import { spawnSync } from "node:child_process";

const localDatabaseUrl = "postgresql://postgres:postgres@127.0.0.1:54329/eve_commerce";
const unreachable = "http://127.0.0.1:9";

const env = {
  ...process.env,
  // Override inherited credentials so reduced instructions cannot shop outside
  // the catalog. Empty values disable the optional integration.
  AGENTCARD_CLIENT_ID: "",
  AGENTCARD_CLIENT_SECRET: "",
  BETTER_AUTH_URL: unreachable,
  DATABASE_URL: localDatabaseUrl,
  DATABASE_URL_UNPOOLED: localDatabaseUrl,
  NODE_ENV: "development" as const,
};

function run(command: string, args: string[]) {
  const result = spawnSync(command, args, { env, stdio: "inherit" });
  if (result.status !== 0) process.exit(result.status ?? 1);
}

run("docker", ["compose", "up", "--detach", "--wait"]);
run("pnpm", ["db:migrate"]);
// Cases run one at a time because Personal Info uses the fixed local shopper.
run("pnpm", [
  "exec",
  "eve",
  "eval",
  "agent",
  "--strict",
  "--max-concurrency",
  "1",
  ...process.argv.slice(2),
]);
