import { test } from "node:test";
import assert from "node:assert/strict";
import { demo } from "../apps/cli/demo.ts";
import { project } from "../packages/player/index.ts";
import { storyboard } from "../apps/ask/storyboard.ts";
import { retime, splitShot } from "../packages/player/editing.ts";
const d = demo();
test("storyboard narration stays reviewable, bounded and attributed to AI analysis", async () => {
  const rows = [{ ...d.items[0], url: "pr" }];
  const { steps } = await storyboard(
    rows,
    "talk",
    30,
    async () => '[[0,7,"One. Two."]]',
  );
  assert.equal(steps[0].anchors?.length, 2);
  assert.ok(
    steps[0].anchors?.every((a) => a.kind === "analysis" && a.url === "pr"),
  );
  for (const s of [
    '[[0,35,"over"]]',
    '[[30,4,"unknown"]]',
    '[[0,5,"a"],[0,5,"b"]]',
  ])
    await assert.rejects(storyboard(rows, "x", 30, async () => s));
});
test("split, re-time and public projection preserve valid cues and exclude private camera metadata", () => {
  const s = {
    ...d.tours[0].steps[0],
    camera: "secret",
    cameraKeys: [
      { at: 1, x: 0, y: 0, scale: 1 },
      { at: 5, x: 22, y: 0, scale: 1.2 },
    ],
    timedText: [{ at: 0, text: "line", zh: "", line: 0 }],
  };
  const steps = splitShot(s, 3, "second");
  assert.equal(steps[1].cameraKeys?.[0].at, 2);
  const doc = project(retime({ ...d.tours[0], steps }, 2), d.items);
  assert.equal(doc.steps[1].cameraKeys?.[0].at, 4);
  assert.equal(doc.steps[1].timedText?.[0].at, 0);
  assert.ok(!JSON.stringify(doc).includes("secret"));
  assert.throws(() => splitShot({ ...s, audioEn: "voice.wav" }, 3, "id"));
});
