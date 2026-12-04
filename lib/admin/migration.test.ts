import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";

test("deployment ledger SQL matches the journal and exact migration file hashes", () => {
  const journal = JSON.parse(readFileSync(new URL("../../migrations/postgres/meta/_journal.json", import.meta.url), "utf8")) as { entries: Array<{ idx: number; tag: string; when: number; }>; };
  const docs = readFileSync(new URL("../../docs/deployment.md", import.meta.url), "utf8");
  assert.equal(journal.entries.length, 4);
  assert.ok(journal.entries[3]!.when > 1795562425430);
  for (const entry of journal.entries) {
    const bytes = readFileSync(new URL(`../../migrations/postgres/${entry.tag}.sql`, import.meta.url));
    const hash = createHash("sha256").update(bytes).digest("hex");
    assert.ok(docs.includes(`('${hash}', ${entry.when}::bigint)`), entry.tag);
  }
});
