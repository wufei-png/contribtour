import { canvasTheme } from "./appearance.ts";
import { Trophy, Download } from "lucide-react";
import React, { useState } from "react";
import {
  type Activity,
  key,
  stats,
  closedBy,
} from "../../packages/core/index.ts";
export function Growth({
  rows,
  zh,
  user,
  at,
  demo,
}: {
  rows: Activity[];
  zh: boolean;
  user: string;
  at: string;
  demo: boolean;
}) {
  const [goal, set] = useState(5);
  const t = (en: string, cn: string) => (zh ? cn : en);
  const ordered = rows.slice().sort((a, b) => a.date.localeCompare(b.date));
  const first = ordered.find((r) =>
    r.issues.some((i) => i.other && closedBy(r, i)),
  );
  const [repos, prs, merged, issues, reviews, fixes] = stats(rows);
  const measures = [
    [repos, t("Repositories", "仓库")],
    [merged + "/" + prs, t("Merged PRs", "已合并 PR")],
    [issues, "Issues"],
    [reviews, t("Reviews", "评审")],
    [fixes, t("Community fixes", "社区问题修复")],
  ] as const;
  const range = ordered[0]?.date + " — " + ordered.at(-1)?.date;
  function download() {
    const c = document.createElement("canvas");
    c.width = 1200;
    c.height = 630;
    const g = c.getContext("2d")!;
    const theme = canvasTheme(document.documentElement);
    const gradient = g.createLinearGradient(0, 0, 1200, 630);
    gradient.addColorStop(0, theme.paper);
    gradient.addColorStop(1, theme.tint);
    g.fillStyle = gradient;
    g.fillRect(0, 0, c.width, c.height);
    const write = (
      text: string,
      x: number,
      y: number,
      size: number,
      color = theme.ink,
      width = 1070,
    ) => {
      g.font = "600 " + size + "px " + theme.font;
      g.fillStyle = color;
      g.fillText(text, x, y, width);
    };
    write(
      "CONTRIBTOUR    /    " +
        (demo ? "DEMO" : t("SELECTED ACTIVITY", "筛选范围内的活动")),
      60,
      78,
      24,
      theme.accent,
    );
    write("@" + user, 60, 174, 62);
    write(range, 60, 224, 28);
    measures.forEach(([n, label], i) => {
      write(String(n), 60 + i * 222, 352, 48, theme.accent, 202);
      write(label, 60 + i * 222, 396, 20, theme.text, 208);
    });
    write(
      t(
        "Creation dates · outcomes at collection",
        "按创建日期统计 · 结果取采集时点",
      ) +
        "   " +
        at,
      60,
      520,
      22,
    );
    write(t("Filtered records", "筛选记录") + "   " + rows.length, 60, 570, 22);
    const link = document.createElement("a");
    link.href = c.toDataURL("image/png");
    link.download = "contribtour.png";
    link.click();
  }
  if (!rows.length) return null;
  return (
    <details>
      <summary>
        <Trophy /> {t("Milestones & share card", "成长里程碑与分享卡")} ·{" "}
        {range}
      </summary>
      <p>
        {t(
          "Earliest PR in this selection currently credited with closing another person's issue",
          "当前筛选中，按创建时间最早且仍直接关闭他人问题的 PR",
        )}{" "}
        ·{" "}
        {first ? (
          <>
            {first.date}{" "}
            {first.url ? (
              <a href={first.url} target="_blank" rel="noreferrer">
                {key(first)}
              </a>
            ) : (
              key(first)
            )}
          </>
        ) : (
          t("None established", "暂无可核实记录")
        )}
      </p>
      <label>
        {t("Personal goal · community fixes", "个人目标 · 社区问题修复")}{" "}
        <input
          type="number"
          min="1"
          max="9999"
          value={goal}
          onChange={(e) =>
            set(Math.max(1, Math.min(9999, Math.floor(+e.target.value))))
          }
        />
      </label>
      <progress max={goal} value={Math.min(goal, fixes)} /> {fixes}/{goal}
      <p>
        {t(
          "Session only. The PNG includes your handle, dates and filtered counts. No automatic sharing.",
          "目标只在本次会话保留。PNG 包含账号、日期与筛选统计，不自动分享。",
        )}
      </p>
      <button onClick={download}>
        <Download /> {t("Download card", "下载分享卡")} · PNG
      </button>
    </details>
  );
}
