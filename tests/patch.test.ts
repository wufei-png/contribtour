import { test } from "node:test";
import assert from "node:assert/strict";
import { readPatch } from "../apps/studio/source.ts";
import { demo } from "../apps/cli/demo.ts";
test("local patch preview pins the exact head, path, scope and base across read", async () => {
  const base = demo(),
    item = {
      ...base.items[0],
      head: "123",
      evidence: [
        {
          type: "change" as const,
          label: "file",
          path: "a",
          sha: "123",
          url: "anchor",
          additions: 2,
          deletions: 1,
        },
      ],
    };
  const d = {
    ...base,
    version: "v",
    at: "now",
    items: [item],
    demo: false,
    ask: "",
    network: false,
  };
  const q = { id: item.id, source: "anchor", version: d.version };
  let count = 0;
  const request = async (path: string) =>
    path.endsWith("100")
      ? [{ filename: "a", additions: 2, deletions: 1, patch: "+ok" }]
      : {
          node_id: item.id,
          head: { sha: "123" },
          base: {
            repo: { full_name: item.repo, visibility: "public" },
            sha: ++count > 3 ? "changed" : "original",
          },
        };
  await assert.rejects(readPatch(d, { ...q, source: "other" }, request));
  assert.equal(count, 0);
  assert.equal((await readPatch(d, q, request)).patch, "+ok");
  await assert.rejects(readPatch(d, q, request));
});
