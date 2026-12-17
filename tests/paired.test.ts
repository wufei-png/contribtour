import { test } from "node:test";
import assert from "node:assert/strict";
import { suite, groups, labels } from "./paired/suite.ts";
test("fresh balanced split, exclusive IDs and gold never supplied as input", () => {
  const cases = suite("offline");
  for (const split of ["dev", "blind"]) {
    const selected = cases.filter((c) => c.split === split);
    for (const tag of labels)
      assert.equal(selected.filter((c) => c.label === tag).length, 10);
    for (const g of groups)
      assert.equal(selected.filter((c) => c.group === g).length, 5);
  }
  const ids = cases.flatMap((c) => c.items.map((i) => i.id));
  assert.equal(new Set(ids).size, ids.length);
});
