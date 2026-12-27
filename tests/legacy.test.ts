import test from "node:test";
import assert from "node:assert/strict";
import { atlasRoute } from "../apps/site/legacy.ts";
import type { Snapshot } from "../packages/core/index.ts";
const data = {
  profile: {
    name: "Author",
    featured: [
      { ref: "org/deck#2", alias: "slidev", title: "Deck", summary: "Export" },
    ],
  },
  items: [
    { repo: "org/deck", number: 2, kind: "review", id: "other" },
    { repo: "org/deck", number: 2, kind: "pr", id: "fix" },
  ],
} as Snapshot;
test("legacy Atlas bookmarks scope charts and open the authored PR, not a review", () => {
  for (const view of ["space", "sun", "map"])
    assert.deepEqual(
      Object.fromEntries(
        atlasRoute("?case=slidev&view=" + view + "&lang=zh", data),
      ),
      { view, item: "fix", repo: "org/deck", lang: "zh" },
    );
  assert.equal(atlasRoute("?view=list", data).get("view"), "records");
  assert.equal(atlasRoute("?case=slidev", data).get("tour"), "fix");
  assert.equal(atlasRoute("?case=slidev", { ...data, items: [] }).size, 0);
});
