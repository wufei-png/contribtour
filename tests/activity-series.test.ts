import { test } from "node:test";
import assert from "node:assert/strict";
import { demo } from "../apps/cli/demo.ts";
import { activitySeries } from "../apps/site/metrics.ts";
import { stats } from "../packages/core/index.ts";

test("daily trends count distinct repositories and explicit closures per creation day", () => {
  const rows = demo().items;
  const daily = activitySeries(rows.slice().reverse());
  assert.equal(daily.length, 5);
  for (const group of daily) {
    assert.deepEqual(
      group.counts,
      stats(rows.filter((r) => r.date === group.date)),
    );
  }
  assert.equal(daily.at(-1)!.counts[0], 1);
  assert.deepEqual(activitySeries([]), []);
});
test("daily trends cover the last 21 UTC dates and fill days without records", () => {
  const records = ["2022-03-01", "2024-02-28", "2024-03-01"].map((date) => ({
    ...demo().items[0],
    date,
  }));
  const series = activitySeries(records);
  assert.equal(series.length, 21);
  assert.equal(series[0].date, "2024-02-10");
  assert.deepEqual(series.at(-2), {
    date: "2024-02-29",
    counts: [0, 0, 0, 0, 0, 0],
  });
  assert.equal(series.at(-1)!.counts[1], 1);
});
