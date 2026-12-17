import assert from "node:assert/strict";
import { test } from "node:test";
import { story } from "../packages/player/story.ts";
import { demo } from "../apps/cli/demo.ts";
const data = demo(),
  base = data.items[0],
  step = data.tours[0].steps[0];
const item = {
  ...base,
  url: "pr",
  issues: [{ ...base.issues[0], url: "ticket" }],
  evidence: [
    { url: "commit", label: "Commit 1a", authors: ["another"] },
    { url: "diff", label: "Diff · tests/test_foo.py" },
    { url: "check", label: "GitHub check rollup", check: "FAILURE" },
  ],
};
test("each frame follows the cited record, without claiming a CI pass or attributing another commit", () => {
  const scene = (source: string) =>
    story({ ...step, id: "legacy", source }, item, false);
  assert.equal(scene("ticket").scene, "problem");
  assert.equal(scene("pr").scene, "record");
  assert.equal(scene("commit").detail, "@another");
  assert.equal(scene("diff").scene, "test");
  assert.equal(scene("diff").headline, "test_foo.py");
  assert.equal(scene("check").headline, "CI · FAILURE");
  const result = story({ ...step, scene: "result" }, item, false);
  assert.equal(result.headline, "MERGED");
  assert.equal(result.meta, "CI · FAILURE");
  assert.equal(
    story({ ...step, scene: "test" }, base, false).meta,
    "CI unknown",
  );
});
test("open issue stays open after merge and a non-merged record never draws a merge", () => {
  const outcome = { ...step, scene: "result" };
  const frame = story(
    outcome,
    { ...item, issues: [{ ...item.issues[0], state: "OPEN" }] },
    false,
  );
  assert.match(frame.detail, /OPEN/);
  assert.equal(frame.closure, false);
  assert.equal(story(outcome, { ...item, state: "OPEN" }, true).merged, false);
});
