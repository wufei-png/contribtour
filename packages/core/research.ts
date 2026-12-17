import type { Activity } from "./index.ts";
export function paths(rows: Activity[], seedId: string, network = false) {
  const seed = rows.find((r) => r.id === seedId);
  if (!seed) return [];
  const links = new Set(
    [seed.url, ...seed.issues.map((i) => i.url)].filter(Boolean),
  );
  const authors = new Set(
    seed.actors.filter((a) => !a.bot && a.role !== "AUTHOR").map((a) => a.name),
  );
  return rows
    .filter((r) => r.id !== seed.id)
    .map((r) => {
      const reasons: string[] = [];
      if ([r.url, ...r.issues.map((i) => i.url)].some((u) => links.has(u)))
        reasons.push("issue");
      if (r.topic && r.topic === seed.topic) reasons.push("topic");
      if (network && r.actors.some((a) => !a.bot && authors.has(a.name)))
        reasons.push("actor");
      if (r.repo === seed.repo) reasons.push("repo");
      return { row: r, reasons };
    })
    .filter((r) => r.reasons.length)
    .sort(
      (a, b) =>
        Number(b.reasons.includes("issue")) -
          Number(a.reasons.includes("issue")) ||
        b.reasons.length - a.reasons.length,
    )
    .slice(0, 7);
}
