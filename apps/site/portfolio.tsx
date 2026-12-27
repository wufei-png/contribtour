import React from "react";
import {
  ArrowRight,
  ArrowUpRight,
  CircleCheck,
  CircleDot,
  GitMerge,
  GitPullRequest,
  MessageSquareText,
  Play,
} from "lucide-react";
import {
  stats,
  key,
  type Activity,
  type Snapshot,
  type Tour,
} from "../../packages/core/index.ts";
import { clock } from "../../packages/player/stage.tsx";
import { status } from "./status.ts";

export function caseTitle(tour: Tour, zh: boolean) {
  return zh && typeof tour.titleZh === "string" && tour.titleZh.trim()
    ? tour.titleZh
    : tour.title;
}
export function Portfolio({
  data,
  picks,
  cases,
  overview,
  zh,
  onPlay,
  onOpen,
  onList,
}: {
  data: Snapshot;
  picks: Activity[];
  cases: Map<string, Tour>;
  overview: Tour;
  zh: boolean;
  onPlay: () => void;
  onOpen: (item: Activity) => void;
  onList: () => void;
}) {
  const t = (en: string, cn: string) => (zh ? cn : en);
  const [item, ...others] = picks;
  const tour = cases.get(item.id)!;
  const [repos, prs, merged, issues, reviews] = stats(data.items);
  const metrics = [
    [repos, t("repos", "个仓库")],
    [prs, t("PRs", "个 PR")],
    [merged, t("merged", "已合并")],
    [issues, "Issue" + (zh ? "" : "s")],
    [reviews, t("reviews", "次评审")],
  ];
  const check = item.evidence.find((e) => e.check)?.check;
  const issue = item.issues[0];
  const issueLabel = issue?.name.startsWith(item.repo + "#")
    ? "Issue #" + issue.name.split("#")[1]
    : issue?.name;
  const example = !item.url && item.example;
  const feature = (x: Activity) =>
    x.kind === "pr"
      ? data.profile?.featured.find((f) => f.ref === key(x))
      : undefined;
  const headline = (x: Activity) => {
    const f = feature(x);
    return f ? (zh && f.zh) || f.title : caseTitle(cases.get(x.id)!, zh);
  };
  const title = headline(item);
  const selected = feature(item);
  const summary = selected
    ? (zh && selected.summaryZh) || selected.summary
    : example
      ? tour.steps
          .slice(0, 2)
          .map((s) => (zh && s.zh) || s.text)
          .join(zh ? "" : " ")
      : item.issues.find((i) => i.title !== title)?.title ||
        [item.topic, item.date].filter(Boolean).join(" · ");
  function state(x: Activity) {
    const Icon =
      x.state === "MERGED"
        ? GitMerge
        : x.kind === "issue"
          ? CircleDot
          : x.kind === "review"
            ? MessageSquareText
            : GitPullRequest;
    return (
      <span className="work-state" style={{ color: status(x.state)[0] }}>
        <Icon />
        {status(x.state)[zh ? 2 : 1]}
      </span>
    );
  }
  function work(x: Activity, i: number) {
    return (
      <button key={x.id} className="card work" onClick={() => onOpen(x)}>
        <i>{i >= 0 ? "0" + (i + 2) : "·"}</i>
        <small>
          {x.repo} #{x.number}
        </small>
        <b>{i >= 0 ? headline(x) : x.title}</b>
        {state(x)}
        <time>{x.date}</time>
        <ArrowUpRight />
      </button>
    );
  }
  return (
    <div className="portfolio">
      <div className="hero identity">
        <div className="byline">
          <h1>{data.profile?.name || data.user}</h1>
          <span>
            {data.demo
              ? t("Fictional demo", "合成数据演示")
              : data.profile
                ? "@" + data.user
                : t("Open source contributor", "开源贡献者")}
          </span>
          {data.demo && (
            <a
              className="real-link"
              href="https://wufei-png.github.io/wufei-png/contributions/"
            >
              {t("View real portfolio", "查看真实作品集")} ↗
            </a>
          )}
          <div className="totals">
            {metrics.map(([n, label]) => (
              <span key={label}>
                <b>{n}</b> {label}
              </span>
            ))}
          </div>
        </div>
        <button className="play with-icon" onClick={onPlay}>
          <Play fill="currentColor" />
          {t("Play portfolio", "播放个人导览")}{" "}
          <span>
            {clock(overview.steps.reduce((n, s) => n + s.seconds, 0))}
          </span>
        </button>
      </div>
      <div className="cases">
        <div className="feature">
          <div className="feature-copy">
            <div className="folio-kicker">
              <b>{t("Featured case", "精选案例")}</b>
              <small>
                {item.repo} #{item.number}
              </small>
            </div>
            <h2 className={title.length > 50 ? "long-title" : ""}>{title}</h2>
            <p>{summary}</p>
            <div className="cover">
              {item.issues[0] && (
                <>
                  {item.issues[0].url ? (
                    <a href={item.issues[0].url}>{issueLabel}</a>
                  ) : (
                    <span>{issueLabel}</span>
                  )}
                  <i />
                </>
              )}
              {item.url ? (
                <a href={item.url}>
                  {item.kind.toUpperCase()} #{item.number}
                </a>
              ) : (
                <span>
                  {item.kind.toUpperCase()} #{item.number}
                </span>
              )}
              <i />
              {state(item)}
            </div>
            <div className="row">
              <button className="card with-icon" onClick={() => onOpen(item)}>
                {t("Read case", "阅读案例")}
                <ArrowUpRight />
              </button>
              {check && (
                <span
                  className="work-state"
                  style={{
                    color:
                      check === "SUCCESS"
                        ? "var(--positive)"
                        : check === "FAILURE"
                          ? "var(--negative)"
                          : undefined,
                  }}
                >
                  {check === "SUCCESS" && <CircleCheck />}CI{" "}
                  {check === "SUCCESS" ? t("passed", "通过") : check}
                </span>
              )}
            </div>
          </div>
        </div>
        {others.map((x, i) => work(x, i))}
        <div className="other-title">
          <h2>{t("Recent activity", "近期动态")}</h2>
          <small>/ {data.items.length}</small>
          <a
            href="#view=records"
            onClick={(e) => {
              e.preventDefault();
              onList();
            }}
          >
            {t("See all", "查看全部")} <ArrowRight />
          </a>
        </div>
        {data.items
          .filter((x) => !picks.includes(x))
          .sort((a, b) => b.date.localeCompare(a.date))
          .slice(0, 4)
          .map((x) => work(x, -1))}
      </div>
    </div>
  );
}
