import { test } from "node:test";
import assert from "node:assert/strict";
import {
  stateAt,
  events,
  profile,
  coverage,
} from "../packages/core/history.ts";
import { demo } from "../apps/cli/demo.ts";
import type { Activity } from "../packages/core/index.ts";
test("close, reopen, then merge is reconstructed without projecting present state backwards", () => {
  const r: Activity = {
    ...demo().items[0],
    date: "2025-01-01",
    transitions: [
      { at: "2025-01-03", state: "CLOSED" },
      { at: "2025-01-05", state: "OPEN" },
      { at: "2025-01-06", state: "CLOSED" },
      { at: "2025-01-06", state: "MERGED" },
    ],
  };
  assert.deepEqual(
    [1, 3, 5, 6].map((i) => stateAt(r, "2025-01-0" + i)),
    ["OPEN", "CLOSED", "OPEN", "MERGED"],
  );
  assert.equal(events(r).length, 4);
  assert.equal(
    stateAt({ ...r, incompleteHistory: true }, "2025-01-05"),
    "UNKNOWN",
  );
});
test("practice counts only head checks and each matching PR once", () => {
  const r = {
    ...demo().items[0],
    head: "head",
    evidence: [
      {
        url: "a",
        label: "x",
        sha: "old",
        check: "SUCCESS",
        path: "tests/a.ts",
      },
      { url: "b", label: "y", path: "tests/b.ts" },
    ],
  };
  const p = profile([r], "alex");
  assert.equal(p.dimensions[0].length, 1);
  assert.equal(p.dimensions[1].length, 0);
  assert.equal(coverage([1, 0], 1, [3, 1]), 75);
  assert.equal(coverage([1], 1, [0]), null);
});
