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
  const m = /^\/(stats|compare|evidence|facts)(?:\s+(.+))?$/i.exec(
    query.trim(),
  );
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
    answer:
      action === "facts"
        ? hits.map((x) => evidenceLine(x, zh)).join("\n")
        : hits
            .map((x) => key(x) + " · " + x.state + " · " + x.title)
            .join("\n"),
  };
}

// A missing event cannot establish a negative; show only confirmed closures.
export function evidenceLine(row: Activity, zh: boolean) {
  const authors = row.actors
    .filter((a) => a.role === "AUTHOR")
    .map((a) => "@" + a.name);
  const closed =
    row.kind === "pr" && row.state === "MERGED"
      ? row.issues
          .filter((i) => i.direct && i.state === "CLOSED")
          .map((i) => i.name)
      : [];
  return [
    key(row),
    row.kind,
    row.state,
    (zh ? "原记录作者 " : "Record author ") + (authors.join(", ") || "—"),
    (zh ? "已核实直接关闭 " : "Confirmed closures ") +
      (closed.join(", ") || "—"),
  ].join(" · ");
}
