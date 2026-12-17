import test from "node:test";
import assert from "node:assert/strict";
import { demo } from "../apps/cli/demo.ts";
import {
  matches,
  publish,
  stats,
  key,
  isDirect,
} from "../packages/core/index.ts";
import { basis, project } from "../packages/player/index.ts";
import { Budget } from "../apps/ask/worker.ts";
const { items, tours } = demo();
const settings = {
  user: "alex",
  network: false,
  withdraw: [],
  excludedAccounts: [],
  excludeBots: true,
  ask: "",
};
test("explicit withdrawal removes both record and background reference", () => {
  const ref = items[0].issues[0];
  const row = { ...items[0], number: 100, id: "issue", kind: "issue" as const };
  const visible = publish([items[0], row], {
    ...settings,
    withdraw: [ref.name],
  });
  assert.equal(visible.length, 1);
  assert.equal(visible[0].issues.length, 0);
  assert.equal(stats(visible)[5], 0);
});
test("unique issue count, re-open, unknown closer and approvals", () => {
  const rows = [items[0], { ...items[0], id: "p2" }];
  assert.equal(stats(rows)[5], 1);
  assert.equal(
    stats(rows.map((r) => ({ ...r, kind: "review", state: "COMMENTED" })))[5],
    0,
  );
  assert.equal(
    isDirect(
      { state: "CLOSED", timelineItems: { nodes: [{ closer: null }] } },
      { id: "p", state: "MERGED" },
    ),
    false,
  );
  assert.notEqual(basis(rows[0]), basis({ ...rows[0], state: "OPEN" }));
});
test("cross-repository number collisions preserve independent IDs", () => {
  const rows = [
    { ...items[0], number: 2979 },
    { ...items[0], id: "p2", repo: "other/team", number: 2979 },
  ];
  assert.equal(
    new Set(rows.filter((r) => matches(r, "#2979")).map(key)).size,
    2,
  );
});
test("unknown fields cannot reach public projection", () => {
  const s = tours[0].steps[0];
  assert.throws(() => project({ ...tours[0], steps: [s, s] }, items));
  assert.throws(() =>
    project({ ...tours[0], steps: [{ ...s, text: "" }] }, items),
  );
  assert.doesNotMatch(
    JSON.stringify(
      project({ ...tours[0], privateNote: "LOCAL_SECRET" }, items),
    ),
    /LOCAL_SECRET/,
  );
});
test("quota on last slot uses a serialized storage transaction", async () => {
  let slot: any,
    chain = Promise.resolve();
  const obj = new Budget({
    storage: {
      transaction(f: Function) {
        const pending = chain.then(() =>
          f({
            get: () => slot,
            put: (_: string, value: unknown) => (slot = value),
          }),
        );
        chain = pending;
        return pending;
      },
    },
  });
  const results = await Promise.all(
    [1, 2, 3].map(() =>
      obj.fetch(
        new Request("https://budget.invalid", { headers: { limit: "1" } }),
      ),
    ),
  );
  assert.deepEqual(
    results.map((x) => x.status),
    [204, 429, 429],
  );
});
import { rank } from "../packages/core/rank.ts";
test("ranking prioritizes issue IDs without expanding the requested scope", () => {
  assert.equal(rank(items, "why #111?")[0].number, 111);
  assert.equal(rank(items.slice(0, 1), "why #111?").length, 1);
});
test("withdrawing an issue by Node ID also suppresses its incoming evidence", () => {
  const r = items[0];
  const hidden = { ...r, id: "removed", kind: "issue" as const, number: 100 };
  const result = publish([r, hidden], { ...settings, withdraw: ["removed"] });
  assert.equal(result[0].issues.length, 0);
});
