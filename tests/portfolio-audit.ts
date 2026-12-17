// Local, read-only acceptance. No network or inference. Input files stay private.
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { reconcile } from "../apps/cli/index-store.ts";
import { engineeringCase } from "../packages/player/case.ts";
import { project, outdated } from "../packages/player/index.ts";
import {
  stats,
  key,
  matches,
  type Snapshot,
  type Activity,
} from "../packages/core/index.ts";
import { stateAt } from "../packages/core/history.ts";
import { contributions } from "../packages/core/attribution.ts";
const read = (file: string) =>
  JSON.parse(readFileSync(file, "utf8")) as Snapshot;
const [current, baseline, links] = process.argv.slice(2);
if (!current) throw Error("Supply snapshot [prototype labelled-snapshot]");
const d = read(current);
const db = new DatabaseSync(":memory:");
reconcile(db, d.items, d.version, d.at);
assert.deepEqual(reconcile(db, d.items, d.version, d.at), {
  added: 0,
  updated: 0,
  removed: 0,
});
db.close();
let scenes = 0;
for (const row of d.items) {
  const steps = engineeringCase(row);
  const doc = project({ steps, id: "case", title: "Audit", version: 1 }, [row]);
  assert.ok(doc.steps.every((s) => !s.generated && !outdated(s, row)));
  scenes += steps.length;
}
console.log(
  "Current selection",
  stats(d.items),
  "scenes",
  scenes,
  "partial",
  d.partial.length,
);
if (baseline && links) {
  const frozen = read(baseline).items,
    labels = read(links).items;
  const enriched = frozen.map((r) => {
    const full = labels.find((i) => key(i) === key(r) && i.kind === r.kind);
    assert.ok(full);
    return { ...full, state: r.state.toUpperCase() };
  });
  const refs = enriched.flatMap((r) => r.issues);
  assert.equal(refs.length, 46);
  assert.equal(
    refs.filter((i) => !frozen.some((r) => key(r) === i.name)).length,
    35,
  );
  assert.deepEqual(stats(enriched).slice(0, 2), [79, 244]);
  assert.equal(stats(enriched)[3], 49);
  const closed = enriched
    .filter((r) => r.state === "MERGED")
    .flatMap((r) =>
      r.issues
        .filter((i) => i.direct && i.state === "CLOSED")
        .map((i) => ({ ...i, repo: r.repo })),
    );
  assert.deepEqual(
    [
      closed.length,
      closed.filter((i) => i.other).length,
      new Set(closed.filter((i) => i.other).map((i) => i.repo)).size,
    ],
    [20, 15, 9],
  );
  const find = (id: string): Activity => {
    const r = d.items.find((x) => key(x) === id);
    assert.ok(r, id);
    return r;
  };
  const credit = contributions(find("vercel-labs/skills#3070"));
  for (const [sha, name] of [
    ["95ef9b36", "wufei-png"],
    ["16e831bc", "antfu"],
  ])
    assert.deepEqual(
      credit
        .filter((a) => a.role === "COMMIT" && a.sha?.startsWith(sha))
        .map((a) => a.name),
      [name],
    );
  const fast = find("PrefectHQ/fastmcp#7039");
  assert.deepEqual(
    ["2026-12-08", "2026-12-11", "2026-12-15"].map((day) => stateAt(fast, day)),
    ["CLOSED", "OPEN", "MERGED"],
  );
  assert.ok(fast.issues.some((i) => i.direct && i.name.endsWith("#7033")));
  assert.ok(
    find("MemMachine/MemMachine#2027").issues.some(
      (i) => i.name.endsWith("#1751") && !i.direct && i.state === "OPEN",
    ),
  );
  assert.equal(find("NVIDIA-NeMo/labs-molt#315").issues.length, 0);
  assert.ok(
    d.items.some(
      (x) =>
        key(x) === "huggingface/lerobot#4975" &&
        x.kind === "review" &&
        x.state === "COMMENTED",
    ),
  );
  assert.ok(d.items.filter((x) => matches(x, "#2979")).length >= 2);
  assert.ok(
    find("slidevjs/slidev#2960").issues.some((i) => i.name.endsWith("#2958")),
  );
  console.log(
    "Historical scope and dated reference cases passed. Refresh changed facts separately.",
  );
}
