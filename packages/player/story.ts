import { closedBy, type Step, type Activity } from "../core/index.ts";
export type Scene = "record" | "problem" | "change" | "test" | "result";

// Author choices win. For legacy tours, use the cited object, never prose.
export function sceneOf(step: Step, item: Activity): Scene {
  const scene = step.scene || step.id.split("-").at(-1);
  if (
    scene === "problem" ||
    scene === "change" ||
    scene === "test" ||
    scene === "result" ||
    scene === "record"
  )
    return scene;
  if (!step.source || step.source === item.url)
    return item.kind === "issue" ? "problem" : "record";
  if (item.issues.some((i) => i.url === step.source)) return "problem";
  const ev = item.evidence.find((e) => e.url === step.source);
  if (
    ev?.check ||
    /^GitHub check|^Diff · .*\btests?\b|^Diff · .*[/_]test_/i.test(
      ev?.label || "",
    )
  )
    return "test";
  if (
    ev?.label.startsWith("Merged ") ||
    ev?.label.startsWith("Release ancestry")
  )
    return "result";
  return ev ? "change" : "record";
}

export function story(step: Step, item: Activity, zh: boolean) {
  const scene = sceneOf(step, item);
  const t = (en: string, cn: string) => (zh ? cn : en);
  const ev = item.evidence.find(
    (e) => step.source && step.source !== item.url && e.url === step.source,
  );
  const issue =
    item.issues.find((i) => step.source && i.url === step.source) ??
    (item.kind === "issue"
      ? undefined
      : (item.issues.find((i) => closedBy(item, i)) ?? item.issues[0]));
  const branch =
    item.kind === "pr"
      ? "PR"
      : item.kind === "issue"
        ? "Issue"
        : t("Review", "评审");
  const ref = branch + " #" + item.number;
  const link = issue?.name.startsWith(item.repo + "#")
    ? "Issue " + issue.name.slice(item.repo.length)
    : issue?.name;
  const check = ev?.check ? ev : item.evidence.find((e) => e.check);
  const author = item.actors.find((a) => a.role === "AUTHOR")?.name;
  const file = ev?.label.startsWith("Diff · ") ? ev.label.slice(7) : undefined;
  const name = file?.split("/").at(-1);
  const folder = file?.split("/").slice(0, -1).join("/") || ref;
  const by = (users: string[]) => users.map((n) => "@" + n).join(" · ");
  const ci = check ? "CI · " + check.check : t("CI unknown", "CI 未知");
  const closure = issue && closedBy(item, issue);
  const status = issue
    ? link + " · " + (closure ? t("Closed by PR", "直接关闭") : issue.state)
    : "";
  const merged = item.kind === "pr" && item.state === "MERGED";
  const result = { scene, merged, closure, ci: check?.check };
  switch (scene) {
    case "problem":
      return {
        ...result,
        headline: link || ref,
        detail: issue?.title || item.title,
        meta: issue ? issue.state : item.date,
      };
    case "change":
      return {
        ...result,
        headline: name || ev?.label || ref,
        detail: file
          ? folder
          : ev?.authors?.length
            ? by(ev.authors)
            : item.title,
        meta: file
          ? t("File diff", "文件变更")
          : ev?.authors?.length
            ? t("Commit authors", "提交署名")
            : author
              ? t("Author · @", "记录作者 · @") + author
              : item.date,
      };
    case "test":
      return {
        ...result,
        headline: name || (ev?.check ? ci : t("Test evidence", "测试依据")),
        detail: file ? folder : ev?.sha ? ev.sha.slice(0, 12) : ref,
        meta: ev?.check ? status || item.state : ci,
      };
    case "result":
      return {
        ...result,
        headline: item.state,
        detail: status || (!ev?.check && ev?.label) || ref,
        meta: ci,
      };
    default:
      return {
        ...result,
        headline: ref,
        detail: item.title,
        meta: [author && "@" + author, item.date].filter(Boolean).join(" · "),
      };
  }
}
