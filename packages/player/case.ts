import { readingTime } from "./guide.ts";
import {
  closedBy,
  key,
  type Activity,
  type Step,
  type Tour,
} from "../core/index.ts";
import { facts, revision } from "./index.ts";
import { sentences } from "./claims.ts";
import { sceneOf, type Scene } from "./story.ts";

// Preserve arbitrary edits, including translated narration, timing and branches.
// Only the private draft carries this baseline. Public exports use project().
function signature(s: Step) {
  const { id, generated, revision, ...rest } = s;
  return JSON.stringify(rest);
}
export function engineeringCase(r: Activity): Step[] {
  if (!r.url) return facts(r);
  const out: Step[] = [];
  function add(
    slot: string,
    scene: Scene,
    text: string,
    zh: string,
    source: string,
    expectation?: Step["expectation"],
  ) {
    const s: Step = {
      id: slot,
      ref: r.id,
      seconds: readingTime(text, zh),
      scene,
      text,
      zh,
      source,
      provenance: "record",
      expectation,
    };
    s.anchors = (["text", "zh"] as const).flatMap((lang) =>
      sentences(s[lang]!).map((part, index) => ({
        lang,
        index,
        text: part,
        url: source,
        kind: "source" as const,
        expectation,
      })),
    );
    s.revision = revision(s, r);
    s.generated = { slot, base: signature(s) };
    out.push(s);
  }
  const who = (names?: string[]) =>
    names?.map((n) => "@" + n).join(" · ") || "—";
  const author = r.actors.find((a) => a.role === "AUTHOR");
  const lead =
    r.kind === "review" ? "Review" : r.kind === "pr" ? "PR" : "Issue";
  add(
    "record",
    r.kind === "issue" ? "problem" : "record",
    lead + " · " + r.title,
    (r.kind === "review" ? "评审" : lead) + " · " + r.title,
    r.url,
  );
  if (r.kind === "pr") {
    const issue = r.issues.find((i) => closedBy(r, i)) ?? r.issues[0];
    if (issue?.url)
      add(
        "issue:" + issue.url,
        "problem",
        issue.name + " · " + issue.title,
        issue.name + " · " + issue.title,
        issue.url,
      );
    const evidence = r.evidence.filter((e) => e.url);
    const commits = evidence.filter((e) => e.label.startsWith("Commit "));
    const files = evidence.filter((e) => e.label.startsWith("Diff · "));
    const checks = evidence.filter((e) => e.check);
    const review = evidence.find((e) => e.type === "review");
    const release = evidence.find((e) =>
      e.label.startsWith("Release ancestry"),
    );
    for (const c of commits.slice(0, 4)) {
      const names = who(c.authors);
      add(
        "commit:" + c.url,
        "change",
        c.label + " · recorded authors " + names,
        c.label + " · 提交署名 " + names,
        c.url,
      );
    }
    for (const f of files.slice(0, 4)) {
      const name = f.path || f.label.slice(7);
      const stats =
        f.additions !== undefined && f.deletions !== undefined
          ? " · +" + f.additions + " −" + f.deletions
          : "";
      const scene = sceneOf(
        { text: "", seconds: 1, ref: r.id, id: "source", source: f.url },
        r,
      );
      add(
        "file:" + f.url,
        scene,
        "Changed " + name + stats,
        "变更文件 " + name + stats,
        f.url,
      );
    }
    if (review)
      add(
        "review:" + review.url,
        "record",
        review.label + " · " + who(review.authors),
        review.label + " · " + who(review.authors),
        review.url,
      );
    for (const c of checks.slice(0, 2))
      add(
        "check:" + c.url,
        "test",
        c.label,
        c.label,
        c.url,
        c.sha && c.check === "SUCCESS" ? "checksPassed" : undefined,
      );
    if (release?.sha)
      add(
        "release:" + release.url,
        "result",
        release.label,
        release.label,
        release.url,
        "releaseAncestor",
      );
    if (issue?.url && closedBy(r, issue))
      add(
        "closure:" + issue.url,
        "result",
        key(r) + " directly closed " + issue.name,
        key(r) + " 直接关闭 " + issue.name,
        issue.url,
        "closedByPR",
      );
  }
  const attribution =
    r.kind === "review"
      ? who(
          r.evidence.find((e) => e.type === "review" && e.url === r.url)
            ?.authors,
        )
      : author
        ? "@" + author.name
        : "—";
  const end = [key(r), lead, r.state, attribution].join(" · ");
  add(
    "outcome",
    "result",
    end,
    end,
    r.url,
    r.kind === "pr" && r.state === "MERGED" ? "merged" : undefined,
  );
  return out;
}
export function refreshCase(tour: Tour, r: Activity) {
  const candidates = engineeringCase(r);
  const slots = new Map(candidates.map((s) => [s.generated?.slot, s]));
  let updated = 0,
    protectedCount = 0;
  const steps = tour.steps.map((s) => {
    if (s.ref !== r.id || !s.generated) return s;
    const next = slots.get(s.generated.slot);
    if (!next || signature(s) !== s.generated.base) {
      protectedCount++;
      return s;
    }
    if (next.revision === s.revision && signature(next) === signature(s))
      return s;
    updated++;
    return { ...next, id: s.id };
  });
  return { tour: { ...tour, steps }, updated, protectedCount };
}
