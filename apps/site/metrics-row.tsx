import React, { useState } from "react";
import {
  BookMarked,
  GitPullRequest,
  GitMerge,
  CircleDot,
  MessageSquareText,
  ShieldCheck,
} from "lucide-react";
import { type activitySeries } from "./metrics.ts";

const icons = [
  BookMarked,
  GitPullRequest,
  GitMerge,
  CircleDot,
  MessageSquareText,
  ShieldCheck,
];
export function Metrics({
  series,
  totals,
  labels,
  zh,
}: {
  series: ReturnType<typeof activitySeries>;
  totals: number[];
  labels: string[];
  zh: boolean;
}) {
  const [cursor, setCursor] = useState<number>();
  const [metric, setMetric] = useState<number>();
  const selected = cursor == null ? undefined : series[cursor];
  const last = series.length - 1;
  function inspect(e: React.PointerEvent<HTMLDivElement>, i: number) {
    setMetric(i);
    const box = e.currentTarget.getBoundingClientRect();
    setCursor(
      Math.min(
        last,
        Math.max(
          0,
          Math.floor(((e.clientX - box.left) * series.length) / box.width),
        ),
      ),
    );
  }
  return (
    <div
      className="stats"
      role="group"
      aria-label={zh ? "筛选结果统计" : "Filtered activity"}
    >
      {totals.map((total, i) => {
        const Icon = icons[i];
        const peak = Math.max(1, ...series.map((s) => s.counts[i]));
        return (
          <div key={labels[i]}>
            <span>
              <Icon />
              {labels[i]}
            </span>
            <strong>{total}</strong>
            {last > 0 && (
              <div
                className="trend"
                style={{ maxWidth: series.length * 9 }}
                role="slider"
                tabIndex={0}
                aria-label={labels[i] + (zh ? "每日记录" : " by day")}
                aria-valuemin={0}
                aria-valuemax={last}
                aria-valuenow={selected ? cursor : last}
                aria-valuetext={
                  (selected || series[last]).date +
                  " · " +
                  (selected || series[last]).counts[i]
                }
                onFocus={() => {
                  setMetric(i);
                  setCursor((current) => current ?? last);
                }}
                onBlur={() => setCursor(undefined)}
                onKeyDown={(e) => {
                  const k = e.key;
                  if (
                    ![
                      "ArrowLeft",
                      "ArrowRight",
                      "ArrowDown",
                      "ArrowUp",
                      "Home",
                      "End",
                      "Escape",
                    ].includes(k)
                  )
                    return;
                  setMetric(i);
                  e.stopPropagation();
                  e.preventDefault();
                  if (k === "Escape") return e.currentTarget.blur();
                  const delta = k === "ArrowLeft" || k === "ArrowDown" ? -1 : 1;
                  setCursor(
                    k === "Home"
                      ? 0
                      : k === "End"
                        ? last
                        : Math.max(0, Math.min(last, (cursor ?? last) + delta)),
                  );
                }}
                onPointerLeave={(e) => {
                  if (e.pointerType === "mouse") setCursor(undefined);
                }}
                onPointerCancel={() => setCursor(undefined)}
                onPointerDown={(e) => {
                  e.currentTarget.focus({ preventScroll: true });
                  inspect(e, i);
                }}
                onPointerMove={(e) => inspect(e, i)}
              >
                {series.map(({ counts }, j) => (
                  <i
                    key={j}
                    data-active={!!selected && j === cursor}
                    data-empty={!counts[i]}
                    style={{
                      height: Math.max(1, Math.round((22 * counts[i]) / peak)),
                    }}
                  />
                ))}
              </div>
            )}
            {selected && metric === i && (
              <small className="period">
                {selected.date.slice(5)} · {selected.counts[i]}
              </small>
            )}
          </div>
        );
      })}
    </div>
  );
}
