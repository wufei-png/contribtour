import { test } from "node:test";
import assert from "node:assert/strict";
import { demo } from "../apps/cli/demo.ts";
import {
  highlights,
  portfolio,
  beatAt,
  readingTime,
} from "../packages/player/guide.ts";
test("guide respects curation, separates the three examples and preserves the open issue", () => {
  const d = demo();
  const picks = highlights(d.items, d.tours, d.user);
  assert.deepEqual(
    picks.map((x) => x.id),
    ["pr101", "pr111", "pr121"],
  );
  const { tour, slides } = portfolio(d.items, picks, d.user, true);
  assert.match(slides.get("case-pr121")!.rows.at(-1)!.value, /OPEN/);
  const duration = tour.steps.reduce((n, x) => n + x.seconds, 0);
  assert.ok(duration >= 45 && duration <= 75);
  assert.equal(beatAt(8000, 8, 3), 2);
  assert.equal(beatAt(2750, 8, 3), 1);
  assert.ok(readingTime("short") < readingTime("long ".repeat(30)));
});
test("prioritize evidence over recency, never apply sample claims to linked records", () => {
  const d = demo();
  const merged = {
    ...d.items[0],
    url: "https://github.com/relay/river/pull/101",
  };
  const open = {
    ...merged,
    id: "other",
    state: "OPEN",
    issues: [],
    evidence: [],
  };
  assert.equal(highlights([open, merged], [], d.user)[0], merged);
  const { tour } = portfolio([merged], [merged], d.user, false);
  assert.doesNotMatch(JSON.stringify(tour), /ConnectionClosed/);
});
