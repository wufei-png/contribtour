import { test } from "node:test";
import assert from "node:assert/strict";
import { engineeringCase, refreshCase } from "../packages/player/case.ts";
import { demo } from "../apps/cli/demo.ts";
import { project } from "../packages/player/index.ts";
const r = {
  ...demo().items[0],
  url: "pr",
  issues: [],
  evidence: [
    { url: "commit", label: "Commit abc", authors: ["peer"] },
    { url: "ci", label: "CI FAILED", check: "FAILURE" },
  ],
};
test("refresh changes untouched facts only and strips private edit baselines", () => {
  const steps = engineeringCase(r);
  assert.match(steps[1].zh!, /@peer/);
  const tour = { id: "t", title: "t", version: 1, steps };
  assert.ok(!JSON.stringify(project(tour, [r])).includes("generated"));
  assert.equal(refreshCase(tour, r).updated, 0);
  steps[0].text = "edited";
  const result = refreshCase(tour, { ...r, state: "OPEN", title: "new" });
  assert.equal(result.protectedCount, 1);
  assert.equal(result.tour.steps[0].text, "edited");
  assert.match(result.tour.steps.at(-1)!.text, /OPEN/);
  assert.equal(result.tour.steps[1], steps[1]);
});
