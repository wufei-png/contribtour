// Replay only already graded, public synthetic output. Never contact a provider.
import { readFileSync, writeFileSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { execFileSync } from "node:child_process";
import { strict as assert } from "node:assert";
import { suite } from "./cases.ts";
const report = JSON.parse(readFileSync("docs/blind-results.json", "utf8"));
const cases = suite(report.seed).filter((c) => c.split === "blind");
const path = mkdtempSync(join(tmpdir(), "contribtour-replay-"));
writeFileSync(join(path, "seed"), report.seed);
assert.equal(report.predictions.length, 90);
for (const r of report.predictions) {
  const c = cases.find((c) => c.id === r.id);
  assert.ok(c && [1, 2, 3].includes(r.pass));
  assert.ok(r.error || typeof r.value === "boolean");
  assert.ok(r.ids.every((id: string) => r.retrieved.includes(id)));
  assert.ok(
    r.retrieved.every((id: string) => c.items.some((row) => row.id === id)),
  );
  writeFileSync(join(path, r.pass + "-" + r.id + ".json"), JSON.stringify(r), {
    flag: "wx",
  });
}
execFileSync(process.execPath, ["tests/blind/score.ts", path], {
  stdio: "inherit",
});
