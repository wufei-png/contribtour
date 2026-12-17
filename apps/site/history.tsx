import { Practice } from "./practice.tsx";
import { History as HistoryIcon, Download, ShieldCheck } from "lucide-react";
import { Growth } from "./growth.tsx";
import React, { useState, useEffect } from "react";
import { stats, key, type Activity } from "../../packages/core/index.ts";
export function History({
  network,
  user,
  demo,
  all,
  rows,
  day,
  year,
  select,
  zh,
  at,
}: {
  network: boolean;
  user: string;
  demo: boolean;
  all: Activity[];
  rows: Activity[];
  day: string;
  year: string;
  select: (date: string, year: string) => void;
  zh: boolean;
  at: string;
}) {
  const t = (a: string, b: string) => (zh ? b : a);
  const [expanded, expand] = useState(false);
  const [playing, play] = useState(false);
  const dates = [
    ...new Set(all.filter((x) => x.date.startsWith(year)).map((x) => x.date)),
  ].sort();
  const last = dates.length - 1;
  const position = day ? dates.indexOf(day) : last;
  useEffect(() => {
    if (!playing) return;
    if (position >= last) {
      play(false);
      return;
    }
    const timer = setTimeout(() => select(dates[position + 1], year), 900);
    return () => clearTimeout(timer);
  }, [playing, position, year, last, select]);
  const topics = new Map<string, Activity[]>();
  for (const r of rows) {
    const tag = r.topic || "Other";
    if (!topics.has(tag)) topics.set(tag, []);
    topics.get(tag)!.push(r);
  }
  function report() {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob(
        [
          [
            "# " +
              t("Activity report", "活动报告") +
              " · " +
              (year || t("All years", "全部年份")),
            at,
            t(
              "Filtered by creation date. Status at collection.",
              "按创建时间筛选，状态取采集时点。",
            ),
            ...Array.from(topics, ([tag, items]) =>
              [
                "## " + tag,
                ...items.map(
                  (x) =>
                    "- " + [x.date, x.kind, key(x), x.state, x.url].join(" "),
                ),
              ].join("\n"),
            ),
          ].join("\n\n"),
        ],
        { type: "text/markdown" },
      ),
    );
    a.download = "activity-" + (year || "all") + ".md";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  return (
    <details
      className="history"
      onToggle={(e) => {
        expand(e.currentTarget.open);
        if (!e.currentTarget.open) play(false);
      }}
    >
      <summary>
        <HistoryIcon /> {t("Timeline & practice profile", "时间轴与实践画像")} ·{" "}
        {day || year || t("All dates", "全部日期")}
      </summary>
      <p>
        {t(
          "Creation dates only. Outcomes reflect the latest snapshot. Topics use title rules.",
          "按发起日期回放，结果取最近快照。技术主题由标题规则归类。",
        )}
      </p>
      <div className="filters">
        <select
          aria-label="Year"
          value={year}
          onChange={(e) => {
            play(false);
            select("", e.target.value);
          }}
        >
          <option value="">{t("All years", "全部年份")}</option>
          {[...new Set(all.map((x) => x.date.slice(0, 4)))].sort().map((y) => (
            <option key={y}>{y}</option>
          ))}
        </select>
        <button
          disabled={last < 1}
          onClick={() => {
            if (!playing && position >= last) select(dates[0], year);
            play(!playing);
          }}
        >
          {playing ? t("Pause", "暂停") : t("Replay", "回放")}
        </button>
        <input
          aria-label="Activity date"
          type="range"
          min={0}
          max={Math.max(0, last)}
          value={Math.max(0, position)}
          onChange={(e) => {
            play(false);
            select(dates[+e.target.value], year);
          }}
        />
        <small>{dates[position]}</small>
        <button onClick={report}>
          <Download /> {t("Download report", "导出报告")}
        </button>
      </div>
      <Growth user={user} demo={demo} rows={rows} zh={zh} at={at} />
      {expanded && (
        <Practice network={network} user={user} rows={rows} zh={zh} at={at} />
      )}
      {expanded &&
        Array.from(topics, ([tag, items]) => {
          const [repos, prs, merged, issues, reviews, closed] = stats(items);
          return (
            <details key={tag}>
              <summary>
                {tag} · {repos} {t("repos", "仓库")} · {merged}/{prs}{" "}
                {t("merged PRs", "已合并 PR")} · {issues} Issue · {reviews}{" "}
                {t("reviews", "评审")} · <ShieldCheck /> {closed}{" "}
                {t("community fixes", "社区问题修复")}
              </summary>
              {items.map((x) => (
                <p key={x.id}>
                  {x.date} · {x.kind} ·{" "}
                  {x.url ? (
                    <a href={x.url} target="_blank" rel="noreferrer">
                      {key(x)}
                    </a>
                  ) : (
                    key(x)
                  )}{" "}
                  · {x.title}
                </p>
              ))}
            </details>
          );
        })}
    </details>
  );
}
