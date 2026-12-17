import { key, matches, stats, type Activity } from "./index.ts";
import { rank } from "./rank.ts";
export type Turn = { question: string; ids: string[] };
export function context(turns: Turn[], rows: Activity[]) {
  const ids = new Set(rows.map((i) => i.id));
  return turns
    .filter((t) => t.ids.length && t.ids.every((id) => ids.has(id)))
    .slice(-3);
}
export function tool(query: string, rows: Activity[], zh: boolean) {
  const m = /^\/(stats|compare|evidence)(?:\s+(.+))?$/i.exec(query.trim());
  if (!m) return;
  const subset = m[2] ? rows.filter((r) => matches(r, m[2])) : rows;
  const action = m[1].toLowerCase();
  if (!subset.length)
    return {
      ids: [],
      answer: zh ? "没有匹配证据" : "No evidence",
      action: "none",
    };
  if (action === "stats") {
    const [repos, prs, merged, issues, reviews, fixes] = stats(subset);
    return {
      ids: [],
      action: "none",
      answer: zh
        ? `${repos} 仓库 · ${prs} PR · ${merged} 已合并 · ${issues} Issue · ${reviews} 评审 · ${fixes} 社区问题修复`
        : `${repos} repos · ${prs} PRs · ${merged} merged · ${issues} issues · ${reviews} reviews · ${fixes} community fixes`,
    };
  }
  const hits = rank(subset, m[2] || "").slice(0, 5);
  return {
    ids: hits.map((x) => x.id),
    action: action === "compare" ? "compare" : "none",
    answer: hits
      .map((x) => key(x) + " · " + x.state + " · " + x.title)
      .join("\n"),
  };
}
