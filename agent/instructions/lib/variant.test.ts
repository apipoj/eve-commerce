import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { instructionsVariant, optionalInstructions, roleForVariant } from "./variant.ts";

const role = readFileSync(new URL("../content/role/interactive.md", import.meta.url), "utf8");
test("production, unknown, and absent variants preserve full instructions", () => {
  for (const value of [undefined, "full", "typo", "minimal", "no-shopping-guide"]) {
    assert.equal(instructionsVariant(value, "production", "1"), "full");
  }
  assert.equal(instructionsVariant("typo", "test"), "full");
  assert.equal(instructionsVariant(), "full");
  assert.equal(roleForVariant(role, "full"), role);
});
test("reduced variants require the explicit ablation flag outside production", () => {
  for (const value of ["minimal", "no-shopping-guide"] as const) {
    for (const flag of [undefined, "", "0", "true"]) {
      assert.equal(instructionsVariant(value, "test", flag), "full");
    }
    assert.equal(instructionsVariant(value, "test", "1"), value);
    assert.equal(instructionsVariant(value, "development", "1"), value);
    assert.equal(instructionsVariant(value, undefined, "1"), value);
    assert.equal(instructionsVariant(value, "production", "1"), "full");
  }
  assert.equal(instructionsVariant("typo", "test", "1"), "full");
});
test("no-shopping-guide drops the whole section and keeps the next section", () => {
  const result = roleForVariant(role, "no-shopping-guide");
  assert.doesNotMatch(result, /Shopping and checkout|Prefer first-party tools in this order|createdAtLocal/);
  assert.match(result, /# Operating style/);
  assert.match(result, /# Trust boundary/);
});
test("minimal keeps exactly Identity, Language and Trust boundary", () => {
  const result = roleForVariant(role, "minimal");
  assert.deepEqual(result.match(/^# .+$/gm), ["# Identity", "# Language", "# Trust boundary"]);
  assert.doesNotMatch(result, /# Operating style|# Shopping and checkout/);
  assert.match(result, /Never collect card details/);
  assert.equal(optionalInstructions("style", "minimal"), "");
  assert.equal(optionalInstructions("style", "full"), "style");
  assert.equal(optionalInstructions("style", "no-shopping-guide"), "style");
});
test("splitting handles nested headings, final sections, and CRLF", () => {
  const input = "# Identity\nWho\n## Nested\nKeep\n# Shopping and checkout\nDrop\n# Language\nThai\n";
  assert.match(roleForVariant(input, "minimal"), /## Nested\nKeep/);
  assert.doesNotMatch(roleForVariant(input, "no-shopping-guide"), /Drop/);
  assert.match(roleForVariant(input.replaceAll("\n", "\r\n"), "minimal"), /Who/);
});
test("execution safety remains unconditional for every variant", () => {
  const loader = readFileSync(new URL("../10-execution-safety.ts", import.meta.url), "utf8");
  assert.match(loader, /defineInstructions\(\{ content \}\)/);
  assert.doesNotMatch(loader, /variant|process\.env/);
});
