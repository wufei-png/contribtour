import { closedBy, key, type Activity } from "./index.ts";
export function events(r: Activity) {
  if (r.kind === "review")
    return [{ at: r.createdAt || r.date, state: "REVIEW", id: r.id }];
  const merged = new Set(
    r.transitions?.filter((e) => e.state === "MERGED").map((e) => e.at),
  );
  return [
    { at: r.createdAt || r.date, state: "CREATED", id: r.id },
    ...(r.transitions || [])
      .filter((e) => !(e.state === "CLOSED" && merged.has(e.at)))
      .map((e) => ({ ...e, id: r.id })),
  ].sort((a, b) => a.at.localeCompare(b.at));
}
export function stateAt(r: Activity, date: string) {
  if (r.date > date) return "NOT_YET";
  if (r.kind === "review") return "REVIEW";
  if (!r.transitions || r.incompleteHistory) return "UNKNOWN";
  let state = "OPEN";
  for (const e of events(r))
    if (e.at.slice(0, 10) <= date && e.state !== "CREATED") state = e.state;
  return state;
}
export function profile(rows: Activity[], user: string) {
  const prs = rows.filter((r) => r.kind === "pr");
  const matches = (s: string) => s.toLowerCase() === user.toLowerCase();
  const test = (r: Activity) =>
    r.evidence.some(
      (e) => e.path && /(^|[/_.-])(tests?|specs?)([/_.-]|$)/i.test(e.path),
    );
  const checks = (r: Activity) =>
    r.evidence.some((e) => e.sha && e.sha === r.head && e.check === "SUCCESS");
  const shared = (r: Activity) =>
    r.evidence.some(
      (e) => e.type === "commit" && e.authors?.some((n) => !matches(n)),
    );
  const fix = (r: Activity) => r.issues.some((i) => i.other && closedBy(r, i));
  const types = [test, checks, shared, fix];
  return {
    denominator: prs.length,
    months: new Set(rows.map((r) => r.date.slice(0, 7))).size,
    dimensions: types.map((fn) => prs.filter(fn)),
    reviews: new Set(rows.filter((r) => r.kind === "review").map(key)).size,
  };
}
export function coverage(counts: number[], total: number, weights: number[]) {
  if (
    !total ||
    counts.length !== weights.length ||
    weights.some((v) => !Number.isInteger(v) || v < 0 || v > 10)
  )
    return null;
  const sum = weights.reduce((a, b) => a + b, 0);
  return sum
    ? Math.round(
        (100 * counts.reduce((a, n, i) => a + n * weights[i], 0)) /
          (sum * total),
      )
    : null;
}
