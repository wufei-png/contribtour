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
  const comparison = compareNumbers(query, rows, zh);
  if (comparison) return comparison;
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

// Multi-PR verification is a lookup, not an inference. Do not silently
// choose one of two repos sharing a number, or widen a restricted selection.
export function compareNumbers(query: string, rows: Activity[], zh: boolean) {
  if (!/^\/verify\b/i.test(query.trim())) return;
  const refs = [...new Set(query.match(/(?:[\w.-]+\/[\w.-]+)?#\d+/g) || [])];
  if (refs.length < 2) return;
  const hits: Activity[] = [];
  for (const ref of refs) {
    const options = rows.filter(
      (r) =>
        r.kind === "pr" &&
        (ref.startsWith("#")
          ? "#" + r.number === ref
          : key(r).toLowerCase() === ref.toLowerCase()),
    );
    if (options.length !== 1)
      return {
        ids: [],
        action: "none",
        answer: zh
          ? "范围内编号缺失或不唯一，请指定 owner/repo#编号 并检查范围。"
          : "Missing or ambiguous PR in scope. Check filters and use owner/repo#number.",
      };
    if (!hits.includes(options[0])) hits.push(options[0]);
  }
  const merged = hits.filter((r) => r.state === "MERGED").length;
  const open = hits.filter((r) => r.state === "OPEN").length;
  return {
    action: "none",
    ids: hits.map((r) => r.id),
    answer: [
      zh
        ? "仅核对原始状态，其他判断需查证。"
        : "Recorded states only. Other claims need verification.",
      merged +
        " MERGED · " +
        open +
        " OPEN · " +
        (hits.length - merged - open) +
        " CLOSED",
      ...hits.map((r) => evidenceLine(r, zh)),
    ].join("\n"),
  };
}
