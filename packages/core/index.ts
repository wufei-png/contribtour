export type Activity = {
  example?: {
    diagram?: "stream" | "slides" | "padding" | "retry" | "cancel";
    input: [string, string];
    before: [string, string];
    after: [string, string];
    risk: [string, string];
    check: [string, string];
  };
  id: string;
  repo: string;
  number: number;
  title: string;
  kind: "pr" | "issue" | "review";
  state: string;
  date: string;
  createdAt?: string;
  head?: string;
  incompleteHistory?: boolean;
  transitions?: { at: string; state: "OPEN" | "CLOSED" | "MERGED" }[];
  url: string;
  // The subject of a review or PR can have multiple participants.
  actors: { name: string; role: string; bot?: boolean }[];
  issues: {
    name: string;
    title: string;
    url: string;
    direct: boolean;
    other: boolean;
    reporter?: string;
    state: string;
  }[];
  evidence: {
    label: string;
    url: string;
    authors?: string[];
    sha?: string;
    check?: string;
    at?: string;
    type?:
      | "review"
      | "discussion"
      | "line"
      | "change"
      | "commit"
      | "merge"
      | "check";
    path?: string;
    line?: number;
    additions?: number;
    deletions?: number;
    changeType?: string;
  }[];
  topic?: string;
};
export type Step = {
  voiceTimes?: import("../player/sync.ts").Timings;
  cameraKeys?: import("../player/editing.ts").Frame[];
  generated?: { slot: string; base: string };
  anchors?: import("../player/claims.ts").Anchor[];
  excerpt?: string;
  timedText?: import("../player/captions.ts").Caption[];
  id: string;
  ref: string;
  text: string;
  seconds: number;
  zh?: string;
  source?: string;
  branch?: string;
  music?: string;
  musicGain?: number;
  musicStart?: number;
  voiceGain?: number;
  audioEn?: string;
  audioZh?: string;
  zoom?: number;
  citations?: string[];
  provenance?: "record" | "author" | "analysis" | "unknown";
  revision?: string;
  expectation?: "merged" | "closedByPR" | "checksPassed" | "releaseAncestor";
  [key: string]: unknown;
};
export type Tour = {
  mixClips?: import("../player/media.ts").Clip[];
  id: string;
  version: number;
  title: string;
  steps: Step[];
  [key: string]: unknown;
};
export type Config = {
  user: string;
  network: boolean;
  excludedAccounts: string[];
  excludeBots: boolean;
  withdraw: string[];
  ask: string;
  repos?: string[];
  releases?: Record<string, string>;
};
export type Snapshot = {
  profile?: {
    name: string;
    featured: {
      ref: string;
      alias?: string;
      title: string;
      summary: string;
      zh?: string;
      summaryZh?: string;
    }[];
  };
  offlineVoice?: boolean;
  changes?: {
    id: string;
    oldState: string | null;
    newState: string;
    at: string;
  }[];
  localModel?: { model: string; effort?: string };
  user: string;
  demo: boolean;
  version: string;
  at: string;
  items: Activity[];
  network: boolean;
  ask: string;
  tours: Tour[];
  partial: string[];
};
export const key = (x: Activity) => x.repo + "#" + x.number;
export function closedBy(row: Activity, issue: Activity["issues"][number]) {
  return (
    row.kind === "pr" &&
    row.state === "MERGED" &&
    issue.direct &&
    issue.state === "CLOSED"
  );
}
export function stats(items: Activity[]) {
  const prs = items.filter((i) => i.kind === "pr");
  return [
    new Set(items.map((i) => i.repo)).size,
    prs.length,
    prs.filter((i) => i.state === "MERGED").length,
    items.filter((i) => i.kind === "issue").length,
    items.filter((i) => i.kind === "review").length,
    new Set(
      prs
        .filter((i) => i.state === "MERGED")
        .flatMap((i) =>
          i.issues
            .filter((s) => s.other && closedBy(i, s))
            .map((s) => s.url || s.name),
        ),
    ).size,
  ];
}
export function matches(i: Activity, query: string) {
  const text = [key(i), i.title, i.topic, ...i.issues.map((r) => r.title)]
    .join(" ")
    .toLowerCase();
  return query
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .every((q) => {
      if (/^#\d+$/.test(q)) return i.number === Number(q.slice(1));
      if (["流式", "stream", "断线", "断开"].includes(q))
        return (
          /\b(stream(s|ing|ed)?|sse|disconnect\w*)\b/.test(text) ||
          text.includes("流式")
        );
      return text.includes(q);
    });
}
export function publish(rows: Activity[], cfg: Config) {
  const banned = new Set(cfg.excludedAccounts.map((n) => n.toLowerCase()));
  const ok = (id: string, label: string, url: string) =>
    ![id, label, url].some((v) => cfg.withdraw.includes(v));
  const hidden = new Set(cfg.withdraw);
  for (const r of rows)
    if (hidden.has(r.id) || hidden.has(r.url) || hidden.has(key(r))) {
      hidden.add(key(r));
      if (r.url) hidden.add(r.url.split("#")[0]);
    }
  return rows
    .filter(
      (r) =>
        !hidden.has(key(r)) &&
        ok(r.id, key(r), r.url) &&
        (!cfg.repos || cfg.repos.includes(r.repo)),
    )
    .map((r) => ({
      ...r,
      actors: r.actors.filter(
        (a) => !banned.has(a.name.toLowerCase()) && !(cfg.excludeBots && a.bot),
      ),
      issues: r.issues
        .filter(
          (x) =>
            !hidden.has(x.name) &&
            !hidden.has(x.url) &&
            (!cfg.repos || cfg.repos.includes(x.name.split("#")[0])),
        )
        .map((x) =>
          x.reporter &&
          (banned.has(x.reporter.toLowerCase()) ||
            (cfg.excludeBots && x.reporter.endsWith("[bot]")))
            ? { ...x, reporter: undefined }
            : x,
        ),
      evidence: r.evidence
        .filter((e) => !cfg.withdraw.includes(e.url))
        .map((e) =>
          e.authors
            ? {
                ...e,
                authors: e.authors.filter(
                  (name) =>
                    !banned.has(name.toLowerCase()) &&
                    !(cfg.excludeBots && name.endsWith("[bot]")),
                ),
              }
            : e,
        ),
    }));
}
export function isDirect(issue: any, pr: any) {
  return (
    pr.state === "MERGED" &&
    issue.state === "CLOSED" &&
    issue.timelineItems?.nodes.at(-1)?.closer?.id === pr.id
  );
}
export function topic(title: string) {
  if (/stream|http|replay|timeout|session|retry|connect/i.test(title))
    return "Reliability";
  if (/eval|loss|model|train|token/i.test(title)) return "ML systems";
  if (/doc|guide|example/i.test(title)) return "Documentation";
  if (/cli|install|tool|plugin/i.test(title)) return "Developer tools";
  return "Engineering";
}
