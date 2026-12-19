import { stats, type Activity } from "../../packages/core/index.ts";

// Use UTC creation dates, with the last matching record as the right edge.
// Reuse stats so a day with several PRs in one repo counts that repo once.
export function activitySeries(rows: Activity[]) {
  const day = 86400000;
  const byDate = new Map<string, Activity[]>();
  let first = Infinity,
    last = -Infinity;
  for (const row of rows) {
    const date = row.date.slice(0, 10);
    const stamp = Date.parse(date);
    if (!Number.isFinite(stamp)) continue;
    first = Math.min(first, stamp);
    last = Math.max(last, stamp);
    const batch = byDate.get(date);
    if (batch) batch.push(row);
    else byDate.set(date, [row]);
  }
  if (!byDate.size) return [];
  const days = Math.min(21, Math.floor((last - first) / day) + 1);
  return Array.from({ length: days }, (_, i) => {
    const date = new Date(last - (days - 1 - i) * day)
      .toISOString()
      .slice(0, 10);
    return { date, counts: stats(byDate.get(date) ?? []) };
  });
}
