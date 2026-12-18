import { closedBy, type Activity, type Tour } from "../core/index.ts";

export function readingTime(text: string, zh = "") {
  const units = Math.max(
    text.trim().split(/\s+/).length / 2.8,
    [...zh.replace(/[\x00-\x7F]+/g, "字")].length / 5,
  );
  return Math.min(14, Math.max(5, Math.ceil(units + 2)));
}

export function highlights(items: Activity[], authored: Tour[], user: string) {
  const by = new Map(items.map((x) => [x.id, x]));
  const curated = authored
    .map((t) => by.get(t.steps[0]?.ref))
    .filter((x): x is Activity => !!x);
  const score = (x: Activity) =>
    (x.kind === "pr" ? 4 : 0) +
    (x.state === "MERGED" ? 5 : 0) +
    (x.issues.some((i) => closedBy(x, i)) ? 4 : x.issues.length ? 2 : 0) +
    (x.actors.some((a) => a.role === "AUTHOR" && a.name === user) ? 3 : 0) +
    (x.evidence.some((e) => e.type === "commit" && e.authors?.includes(user))
      ? 3
      : 0) +
    Number(x.evidence.some((e) => e.check)) +
    Number(x.evidence.some((e) => e.path));
  const ranked = items
    .map((x) => ({ x, n: score(x) }))
    .sort((a, b) => b.n - a.n)
    .map((r) => r.x);
  const pool = [...curated, ...ranked],
    out: Activity[] = [];
  for (const distinct of [true, false])
    for (const x of pool) {
      if (out.includes(x) || (distinct && out.some((r) => r.repo === x.repo)))
        continue;
      out.push(x);
      if (out.length === 3) return out;
    }
  return out;
}
export type Beat = {
  label: string;
  value: string;
  url?: string;
  accent?: string;
};
export type Slide = {
  title: string;
  headline: string;
  rows: Beat[];
  summary?: boolean;
};
export function beatAt(ms: number, seconds: number, count: number) {
  return Math.max(
    0,
    Math.min(count - 1, Math.floor((ms * count) / (1000 * seconds))),
  );
}
export function portfolio(
  items: Activity[],
  picks: Activity[],
  user: string,
  zh: boolean,
) {
  const t = (a: string, b: string) => (zh ? b : a);
  const slides = new Map<string, Slide>();
  const tour: Tour = {
    id: "overview",
    version: 2,
    title: t("Portfolio tour", "个人导览"),
    steps: [],
  };
  if (!picks.length) return { tour, slides };
  function add(id: string, slide: Slide, x = picks[0]) {
    slides.set(id, slide);
    tour.steps.push({
      id,
      ref: x.id,
      text: slide.rows.map((r) => r.label + " · " + r.value).join("\n"),
      seconds: Math.ceil(slide.rows.length * 2.5),
      scene: slide.summary ? "record" : "change",
    });
  }
  const prs = items.filter((x) => x.kind === "pr");
  const repos = new Set(items.map((x) => x.repo));
  const merged = prs.filter((x) => x.state === "MERGED");
  const topics = new Map<string, number>();
  for (const x of items)
    if (x.topic) topics.set(x.topic, (topics.get(x.topic) || 0) + 1);
  const top = [...topics].sort((a, b) => b[1] - a[1]).slice(0, 3);
  add("scope", {
    summary: true,
    title: t("Portfolio", "贡献范围"),
    headline: "@" + user,
    rows: [
      { label: t("Repositories", "仓库"), value: String(repos.size) },
      { label: t("Pull requests", "提交 PR"), value: String(prs.length) },
      {
        label: t("Merged", "已合并"),
        value: String(merged.length) + " / " + prs.length,
      },
    ],
  });
  if (top.length)
    add("topics", {
      summary: true,
      title: t("Topics", "技术方向"),
      headline: t("Most frequent topics", "贡献最多的领域"),
      rows: top.map(([label, n]) => ({
        label,
        value: n + t(" records", " 条记录"),
      })),
    });
  for (const x of picks) {
    const demo = !x.url && x.example;
    const i = zh ? 1 : 0;
    const problem = x.issues.find((y) => closedBy(x, y)) || x.issues[0];
    const files = x.evidence.filter((e) => e.path && e.type === "change");
    const file =
      files.find(
        (e) => !/(^|\/)(docs?|tests?|examples?)\/|\.(md|lock)$/i.test(e.path!),
      ) ?? files[0];
    const check = x.evidence.find((e) => e.check);
    const commit = x.evidence.find(
      (e) => e.type === "commit" && e.authors?.includes(user),
    );
    const rows: Beat[] = demo
      ? [
          { label: t("Before", "修复前"), value: demo.before[i] },
          { label: t("After", "修复后"), value: demo.after[i] },
          { label: t("Check", "如何验证"), value: demo.check[i] },
        ]
      : [
          {
            label: problem ? t("Issue", "关联问题") : t("Subject", "主题"),
            value: problem?.title || x.title,
            url: problem?.url || x.url,
          },
          ...(file
            ? [
                {
                  label: t("File", "变更文件"),
                  value: file.path!,
                  url: file.url,
                },
              ]
            : []),
          ...(commit
            ? [
                {
                  label: t("Commit", "提交署名"),
                  value:
                    "@" +
                    user +
                    " · " +
                    (commit.sha?.slice(0, 8) || commit.label),
                  url: commit.url,
                },
              ]
            : []),
          ...(check
            ? [
                {
                  label: "CI",
                  value:
                    check.check +
                    " · " +
                    (check.sha?.slice(0, 8) ||
                      t("unknown revision", "版本未知")),
                  url: check.url,
                },
              ]
            : []),
        ];
    rows.push({
      label: x.kind.toUpperCase() + " #" + x.number,
      value:
        x.state + (problem ? " · " + problem.name + " " + problem.state : ""),
      url: x.url,
    });
    add(
      "case-" + x.id,
      {
        title: x.repo.split("/").at(-1)!,
        headline: demo || problem ? x.title : x.repo + " #" + x.number,
        rows,
      },
      x,
    );
  }
  const people = new Set(
    items.flatMap((x) =>
      x.actors
        .filter(
          (a) =>
            !a.bot &&
            a.name !== user &&
            [
              "REVIEWED",
              "COMMENTED",
              "MERGED",
              "APPROVED",
              "CHANGES_REQUESTED",
            ].includes(a.role),
        )
        .map((a) => a.name),
    ),
  );
  const closed = new Set(
    merged.flatMap((x) =>
      x.issues.filter((i) => closedBy(x, i)).map((i) => i.name),
    ),
  );
  add("outcomes", {
    summary: true,
    title: t("Outcomes", "协作与结果"),
    headline: t("Across the portfolio", "全部贡献回顾"),
    rows: [
      {
        label: t("Other reviewers & mergers", "参与评审或合并的其他账号"),
        value: String(people.size),
      },
      {
        label: t("Issues closed by merged PRs", "合并直接关闭的问题"),
        value: String(closed.size),
      },
      {
        label: t("Explore", "继续探索"),
        value: t(
          "Pick a case to inspect its evidence.",
          "选择一个案例，逐项核对证据。",
        ),
      },
    ],
  });
  return { tour, slides };
}
