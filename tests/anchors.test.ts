import { test } from "node:test";
import assert from "node:assert/strict";
import { demo } from "../apps/cli/demo.ts";
import { retained, sentences } from "../packages/player/claims.ts";
import {
  project,
  revision,
  outdated,
  conflict,
  available,
} from "../packages/player/index.ts";
import type { Step } from "../packages/core/index.ts";
import { report } from "../packages/player/report.ts";
const row = {
  ...demo().items[0],
  url: "pr",
  evidence: [{ label: "CI", url: "checks", sha: "abc", check: "SUCCESS" }],
};
const s: Step = {
  id: "s",
  ref: row.id,
  seconds: 5,
  text: "Merged. Checks passed.",
  zh: "已合并。测试通过。",
  anchors: [
    {
      lang: "text",
      index: 1,
      text: "Checks passed.",
      url: "checks",
      kind: "source",
      expectation: "checksPassed",
    },
  ],
};
const tour = { id: "t", version: 1, title: "t", steps: [s] };
test("sentence indices survive export and reject relabelled or withdrawn evidence", () => {
  assert.equal(sentences(s.zh!).length, 2);
  assert.equal(sentences("src/a.ts v1.1. Next.").length, 2);
  assert.equal(retained(s, { text: "Merged. Maybe." })?.length, 0);
  assert.throws(() =>
    project({ ...tour, steps: [{ ...s, text: "Other." }] }, [row]),
  );
  const docs = project(tour, [row]);
  assert.match(
    report(docs, () => row, false, "now"),
    /unknown\n- Checks passed.*<checks>/,
  );
  assert.ok(!available(s, { ...row, evidence: [] }));
  const failed = {
    ...row,
    evidence: [{ ...row.evidence[0], check: "FAILURE" }],
  };
  assert.ok(conflict(s, failed));
  assert.ok(outdated({ ...s, revision: revision(s, row) }, failed));
  assert.ok(!conflict(s, row));
  assert.ok(conflict(s, { ...row, head: "newer" }));
});
