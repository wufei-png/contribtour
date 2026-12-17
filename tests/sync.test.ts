import { refresh } from "../apps/cli/github.ts";
import { DatabaseSync } from "node:sqlite";
import { test } from "node:test";
import assert from "node:assert/strict";
test("resume a broken batch, refetch changes, never trust cached visibility", () => {
  const db = new DatabaseSync(":memory:");
  const ids = Array.from({ length: 11 }, (_, i) => String(i));
  let fail = true,
    changed = false,
    hidden = false;
  const misses: string[][] = [];
  function run(q: string, v: any) {
    const full = q.includes(" reviews(first:");
    if (full) {
      misses.push(v.ids);
      if (fail && misses.length === 2) throw Error("offline");
    }
    return {
      nodes: v.ids.map((id: string) => ({
        id,
        repository: {
          visibility: hidden ? "PRIVATE" : "PUBLIC",
          nameWithOwner: "a/b",
        },
        updatedAt: changed && id === "0" ? 2 : 1,
        headRefOid: "sha",
        ci: changed,
        commits: full ? { nodes: [] } : undefined,
      })),
    };
  }
  assert.throws(() => refresh(ids, db, run), /offline/);
  fail = false;
  refresh(ids, db, run);
  assert.deepEqual(misses.at(-1), ["10"]);
  changed = true;
  const records = refresh(ids, db, run);
  assert.deepEqual(misses.at(-1), ["0"]);
  assert.equal(records[1].ci, true);
  assert.deepEqual(records[1].commits.nodes, []);
  hidden = true;
  assert.throws(() => refresh(ids, db, run), /restricted/);
  db.close();
});
