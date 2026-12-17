import { test } from "node:test";
import assert from "node:assert/strict";
import { describe, status } from "../apps/site/status.ts";
test("color is tied to lifecycle, not kind, including unknown and review states", () => {
  for (const kind of ["pr", "issue", "review"]) {
    const record = {
      kind,
      state: "OPEN",
      repo: "a/b",
      number: 3,
      title: "Subject",
    };
    assert.match(describe(record, false), /Open/);
    assert.match(describe({ ...record, state: "CLOSED" }, true), /已关闭/);
  }
  assert.notEqual(status("OPEN")[0], status("CLOSED")[0]);
  assert.notEqual(status("COMMENTED")[0], status("CLOSED")[0]);
  assert.equal(status("toString"), status("UNKNOWN"));
});
