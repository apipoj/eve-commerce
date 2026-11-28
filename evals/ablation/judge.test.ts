import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import { chmod, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import test from "node:test";
import { resolveClaudeBin, runJudgeCli } from "./judge.ts";

test("judge resolves explicit CLI overrides, executable PATH candidates, and the fallback", async () => {
  const root = await mkdtemp(join(tmpdir(), "judge-path-"));
  try {
    const cli = join(root, "claude");
    await writeFile(cli, "#!/bin/sh\nexit 0\n");
    assert.equal(resolveClaudeBin({ PATH: root }), "/home/box/.local/bin/claude");
    await chmod(cli, 0o700);
    assert.equal(resolveClaudeBin({ PATH: root }), cli);
    assert.equal(resolveClaudeBin({ CLAUDE_BIN: "relative-claude", PATH: root }), resolve("relative-claude"));
    assert.equal(resolveClaudeBin({ PATH: "/does-not-exist" }), "/home/box/.local/bin/claude");
  } finally { await rm(root, { recursive: true, force: true }); }
});

test("judge invokes its runner with empty cwd, isolated settings, no tools and plan mode", async () => {
  let cwd = "";
  const result = await runJudgeCli("A/B untrusted reply text", (binary, args, options) => {
    assert.equal(binary, resolveClaudeBin());
    cwd = String(options.cwd);
    assert.notEqual(cwd, process.cwd());
    assert.deepEqual(readdirSync(cwd), []);
    assert.deepEqual(options.stdio, ["ignore", "pipe", "pipe"]);
    assert.deepEqual(args, ["-p", "A/B untrusted reply text", "--model", "claude-opus-5-5", "--effort", "high",
      "--permission-mode", "plan", "--output-format", "json", "--setting-sources", "", "--safe-mode", "--tools", "", "--strict-mcp-config"]);
    return { pid: 0, output: [null, "offline fixture", ""], stdout: "offline fixture", stderr: "", status: 0, signal: null };
  });
  assert.equal(result.stdout, "offline fixture");
  await assert.rejects(readFile(cwd), { code: "ENOENT" });
  await assert.rejects(runJudgeCli("offline failure", (_binary, _args, options) => {
    cwd = String(options.cwd);
    throw new Error("fixture runner failure");
  }), /fixture runner failure/);
  await assert.rejects(readFile(cwd), { code: "ENOENT" });
});
