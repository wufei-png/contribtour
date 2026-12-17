import React, { useMemo, useState } from "react";
import { ChartColumn, History } from "lucide-react";
import {
  events,
  profile,
  coverage,
  stateAt,
} from "../../packages/core/history.ts";
import { key, type Activity } from "../../packages/core/index.ts";
export function Practice({
  rows,
  user,
  zh,
  at,
  network,
}: {
  rows: Activity[];
  user: string;
  zh: boolean;
  at: string;
  network: boolean;
}) {
  const t = (a: string, b: string) => (zh ? b : a);
  const [date, select] = useState(at.slice(0, 10));
  const [weights, change] = useState([1, 1, 1, 1]);
  const [score, enable] = useState(false);
  const p = useMemo(() => profile(rows, user), [rows, user]);
  const sorted = useMemo(
    () =>
      rows
        .flatMap((row) => events(row).map((e) => ({ ...e, row })))
        .sort((a, b) => b.at.localeCompare(a.at)),
    [rows],
  );
  const labels = zh
    ? [
        "改动含测试路径",
        "当前提交 CI 成功",
        "含其他提交署名",
        "直接关闭他人问题",
      ]
    : [
        "Test paths changed",
        "Head CI succeeded",
        "Other commit authors",
        "Direct community closure",
      ];
  const visible = p.dimensions
    .map((_, i) => i)
    .filter((i) => network || i !== 2);
  const counts = new Map<string, number>();
  for (const r of rows) {
    const state = stateAt(r, date);
    counts.set(state, 1 + (counts.get(state) || 0));
  }
  return (
    <>
      <details>
        <summary>
          <History /> {t("Recorded state transitions", "状态事件重建")}
        </summary>
        <label>
          {t("End of day (UTC)", "截至当日结束（UTC）")}{" "}
          <input
            type="date"
            value={date}
            max={at.slice(0, 10)}
            onChange={(e) => {
              if (e.target.value && e.target.validity.valid)
                select(e.target.value);
            }}
          />
        </label>
        <p>
          {t(
            "Current selection only. Missing timelines are unknown. REVIEW means submission only.",
            "只重建当前筛选内的记录。缺少时间线记为未知，REVIEW 只计评审提交。",
          )}
        </p>
        <strong>{[...counts].map(([k, n]) => k + " " + n).join(" · ")}</strong>
        <div className="list">
          {sorted
            .filter((e) => e.at.slice(0, 10) <= date)
            .map(({ row, at, state }, i) => (
              <p key={i}>
                <small>
                  {at} · {state}
                </small>
                　
                {row.url ? (
                  <a href={row.url} target="_blank" rel="noreferrer">
                    {key(row)}
                  </a>
                ) : (
                  key(row)
                )}
              </p>
            ))}
        </div>
      </details>
      <details>
        <summary>
          <ChartColumn /> {t("Practice evidence", "实践证据矩阵")} · {p.months}{" "}
          {t("active months", "个活跃月")}
        </summary>
        <p>
          {t("Review targets", "参与评审的 PR")} · {p.reviews}
        </p>
        <small>
          {t(
            "Observed in selected PRs at collection. Missing evidence does not mean missing ability. Test paths do not prove execution.",
            "按所选 PR 的采集快照统计。缺少证据不代表没有能力，测试路径不证明执行。",
          )}
        </small>
        {visible.map((i) => (
          <details key={i}>
            <summary>
              {labels[i]} · {p.dimensions[i].length}/{p.denominator}
            </summary>
            <progress max={p.denominator || 1} value={p.dimensions[i].length} />
            <div className="list">
              {p.dimensions[i].map((r) => (
                <p key={r.id}>
                  {r.url ? (
                    <a href={r.url} target="_blank" rel="noreferrer">
                      {key(r)}
                    </a>
                  ) : (
                    key(r)
                  )}{" "}
                  · {r.title}
                </p>
              ))}
            </div>
          </details>
        ))}
        <label>
          <input
            type="checkbox"
            checked={score}
            onChange={() => enable(!score)}
          />
          {t("Weighted evidence coverage · v1", "自定义证据覆盖率 · v1")}
        </label>
        {score && (
          <div>
            {visible.map((i) => (
              <label key={i}>
                {labels[i]} × {weights[i]}
                <input
                  type="range"
                  min="0"
                  max="10"
                  value={weights[i]}
                  onChange={(e) =>
                    change(
                      weights.map((n, j) => (i === j ? +e.target.value : n)),
                    )
                  }
                />
              </label>
            ))}
            <p>
              {t(
                "Weighted average of the above rates (%)",
                "以上比例的加权平均值（%）",
              )}{" "}
              ·{" "}
              {coverage(
                visible.map((i) => p.dimensions[i].length),
                p.denominator,
                visible.map((i) => weights[i]),
              ) ?? "—"}
            </p>
          </div>
        )}
      </details>
    </>
  );
}
