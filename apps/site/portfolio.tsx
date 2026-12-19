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
  type Activity,
  type Snapshot,
  type Tour,
} from "../../packages/core/index.ts";
import { clock } from "../../packages/player/stage.tsx";
import { status } from "./status.ts";

function Landscape({ front }: { front: boolean }) {
  return (
    <svg viewBox="0 0 400 244" aria-hidden="true">
      <rect width="400" height="244" fill="#dde9d7" />
      <circle cx="276" cy="69" r="39" fill="#ed7745" />
      <path
        fill="#adcbb6"
        d="M0 107 24 93 31 95 68 71 77 74 89 69 130 105 187 131 240 113 274 119 317 95 353 104 400 72V244H0Z"
      />
      <path
        fill="#83b59b"
        d="M0 91 32 103 55 98 76 109 131 112 176 127 206 110 227 123 248 120 283 137 349 87 363 95 400 85V244H0Z"
      />
      <path
        fill="#549b81"
        d="M0 163 28 152 64 144 89 119 98 118 129 72 139 70 146 56 187 94 200 97 232 134 261 139 288 155 341 126 400 138V244H0Z"
      />
      {front && (
        <>
          <path
            fill="#226f60"
            d="M0 148 34 172 73 158 124 173 168 153 201 165 256 155 286 119 298 121 350 76 363 92 386 102 400 91V244H0Z"
          />
          <path
            fill="#194f44"
            d="M0 120 37 137 75 140 115 164 155 177 186 164 243 184 278 172 311 175 358 139 400 147V244H0Z"
          />
          <path fill="#143e36" d="M0 184Q93 170 175 211T400 166V244H0Z" />
          {Array.from({ length: 110 }, (_, i) => {
            const x = i * 3.75;
            const y = 193 - 19 * Math.cos(x / 62) + Math.sin(i) * 6;
            const h = 8 + (((i * 31) % 29) * Math.abs(200 - x)) / 195;
            return (
              <path
                key={i}
                fill="#143e36"
                d={`M${x} ${y - h}l${h * 0.18} ${h + 10}h-${h * 0.36}z`}
              />
            );
          })}
        </>
      )}
      <path stroke="#204f43" d="M20 22h14m-7 -7v14m12 -7h23" />
    </svg>
  );
}

// The prints are illustrations. The two annotations identify actual records.
function Cover({ item }: { item: Activity }) {
  const linked = item.issues[0]?.name.split("#").at(-1);
  const origin =
    linked && /^\d+$/.test(linked) ? "Issue #" + linked : item.date;
  return (
    <div className="cover" aria-hidden="true">
      <div className="print">
        <Landscape front={false} />
      </div>
      <div className="print front">
        <Landscape front />
      </div>
      <svg
        viewBox="0 0 700 414"
        className="callouts"
        fill="none"
        stroke="#315d4d"
      >
        <path d="M13 23h18M22 14v18M667 379h18M676 370v18M667 23h18M676 14v18M13 379h18M22 370v18" />
        <path d="M270 315H120v30h70M450 89H535V65h114" />
        <circle cx="270" cy="315" r="3" fill="#315d4d" />
        <circle cx="450" cy="89" r="3" fill="#315d4d" />
        <g stroke="none" fill="#1a4436" fontFamily="var(--mono)" fontSize="14">
          <text x="649" y="55" textAnchor="end">
            {origin}
          </text>
          <text x="199" y="350">
            {item.kind.toUpperCase()} #{item.number}
          </text>
          <text
            x="650"
            y="386"
            textAnchor="end"
            fontSize="11"
            letterSpacing="1.2"
          >
            FIG. 01 / {item.state}
          </text>
        </g>
      </svg>
    </div>
  );
}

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
  const example = !item.url && item.example;
  const title = caseTitle(tour, zh);
  const summary = example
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
  return (
    <div className="portfolio">
      <div className="hero identity">
        <div className="monogram" aria-hidden="true">
          {data.user.at(0)?.toLowerCase()}.
        </div>
        <div className="byline">
          <h1>{data.user}</h1>
          <span>
            {data.demo
              ? t("Fictional demo", "合成数据演示")
              : t("Open source contributor", "开源贡献者")}
          </span>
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
            <div className="row">
              <button className="card with-icon" onClick={() => onOpen(item)}>
                {t("Read case", "阅读案例")}
                <ArrowUpRight />
              </button>
              {state(item)}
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
          <Cover item={item} />
        </div>
        <div className="other-title">
          <h2>{t("More contributions", "更多贡献")}</h2>
          <small>/ {data.items.length}</small>
          <a
            href="#explore"
            onClick={(e) => {
              e.preventDefault();
              onList();
            }}
          >
            {t("See all", "查看全部")} <ArrowRight />
          </a>
        </div>
        {others.map((x, i) => (
          <button key={x.id} className="card work" onClick={() => onOpen(x)}>
            <i>0{i + 2}</i>
            <small>
              {x.repo} #{x.number}
            </small>
            <b>{caseTitle(cases.get(x.id)!, zh)}</b>
            {state(x)}
            <time>{x.date}</time>
            <ArrowUpRight />
          </button>
        ))}
      </div>
    </div>
  );
}
