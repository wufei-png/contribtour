import { test } from "node:test";
import assert from "node:assert/strict";
import { suite } from "./blind/cases.ts";
test("isolated blind split and disjoint evidence, six balanced categories", () => {
  const cases = suite("offline");
  assert.equal(
    new Set(cases.flatMap((c) => c.items.map((i) => i.repo))).size,
    cases.flatMap((c) => c.items).length,
  );
  for (const split of ["blind", "dev"]) {
    const batch = cases.filter((c) => c.split === split);
    assert.equal(batch.length, 30);
    for (const group of new Set(cases.map((c) => c.group)))
      assert.equal(batch.filter((c) => c.group === group).length, 5);
    for (const c of batch) assert.equal(typeof c.gold, "boolean");
  }
});
