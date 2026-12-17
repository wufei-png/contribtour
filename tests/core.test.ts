import { test } from "node:test";
import assert from "node:assert/strict";
import { demo } from "../apps/cli/demo.ts";
import { search } from "../apps/cli/github.ts";
import {
  matches,
  stats,
  publish,
  isDirect,
  key,
} from "../packages/core/index.ts";
import { project, changeOrder, timeline } from "../packages/player/index.ts";
const { items, tours } = demo();
test("counts background issues separately", () => {
  assert.deepEqual(stats(items), [5, 18, 12, 4, 3, 3]);
  assert.deepEqual(stats([]), [0, 0, 0, 0, 0, 0]);
});
test("direct closure needs identical PR, merged and currently closed", () => {
  const issue = {
    state: "CLOSED",
    timelineItems: { nodes: [{ closer: { id: "p" } }] },
  };
  const pr = { id: "p", state: "MERGED" };
  assert.ok(isDirect(issue, pr));
  for (const pair of [
    [{ ...issue, state: "OPEN" }, pr],
    [issue, { ...pr, state: "OPEN" }],
    [issue, { ...pr, id: "q" }],
    [{ state: "CLOSED" }, pr],
  ])
    assert.ok(!isDirect(...(pair as [any, any])));
});
test("filters withdrawals, roles and identity", () => {
  const filtered = publish(items, {
    user: "alex",
    network: false,
    withdraw: [key(items[1])],
    excludeBots: true,
    excludedAccounts: ["kai"],
    ask: "",
  });
  assert.equal(filtered.length, items.length - 1);
  assert.ok(!filtered.some((i) => i.actors.some((a) => a.name === "kai")));
  assert.ok(matches(items[0], "流式"));
  assert.ok(!matches({ ...items[1], title: "upstream" }, "stream"));
});
test("edit round trip preserves extensions and public export strips them", () => {
  const doc = {
    ...tours[0],
    tracks: ["private"],
    steps: tours[0].steps.map((s) => ({ ...s, camera: "private" })),
  };
  const edited = changeOrder(JSON.parse(JSON.stringify(doc)), 0, 1);
  assert.equal(edited.steps[1].id, doc.steps[0].id);
  assert.equal(edited.steps[1].camera, "private");
  assert.ok(!JSON.stringify(project(edited, items)).includes("private"));
  assert.throws(() => project(edited, []));
  assert.throws(() =>
    project(
      {
        ...doc,
        steps: [{ ...doc.steps[0], source: "https://untrusted.invalid" }],
      },
      items,
    ),
  );
  assert.equal(timeline(8, 2, 12), 6000);
});
test("splits search and fails on incomplete retrieval", () => {
  let count = 0;
  const ids = search("test", 0, 3, () => ({
    search: {
      issueCount: ++count === 1 ? 1001 : 1,
      nodes: [{ id: String(count) }],
      pageInfo: {},
    },
  }));
  assert.deepEqual(ids, ["2", "3"]);
  assert.throws(() =>
    search("test", 1, 2, () => ({
      search: { issueCount: 2, nodes: [], pageInfo: {} },
    })),
  );
});
