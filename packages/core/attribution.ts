import type { Activity } from "./index.ts";
export function contributions(r: Activity) {
  const events: {
    name: string;
    role: string;
    url: string;
    at?: string;
    sha?: string;
  }[] = [];
  for (const a of r.actors) {
    if (a.role === "AUTHOR")
      events.push({
        name: a.name,
        role: r.kind === "issue" ? "ISSUE_AUTHOR" : "PR_AUTHOR",
        url: r.url.split("#")[0],
        at: r.kind === "review" ? undefined : r.createdAt,
      });
    if (a.role === "MERGED" && r.kind === "pr" && r.state === "MERGED")
      events.push({
        name: a.name,
        role: "MERGED",
        url: r.url,
        at: r.evidence.find((e) => e.type === "merge")?.at,
      });
  }
  for (const i of r.issues)
    if (i.reporter)
      events.push({ name: i.reporter, role: "REPORTED", url: i.url });
  for (const e of r.evidence) {
    const role =
      e.type === "review"
        ? e.label
        : e.type === "line"
          ? "CODE_COMMENT"
          : e.type === "discussion"
            ? "DISCUSSION"
            : e.label.startsWith("Commit ")
              ? "COMMIT"
              : undefined;
    if (role)
      for (const name of e.authors || [])
        events.push({ name, role, url: e.url, at: e.at, sha: e.sha });
  }
  return events;
}
