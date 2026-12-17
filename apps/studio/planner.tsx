import { WandSparkles } from "lucide-react";
import { Director } from "./director.tsx";
import React, { useState, useMemo } from "react";
import { plan, type Mode } from "../../packages/player/plan.ts";
import { key, type Step, type Activity } from "../../packages/core/index.ts";
export function Planner({
  model,
  version,
  rows,
  steps,
  append,
  zh,
}: {
  model?: string;
  version: string;
  rows: Activity[];
  steps: Step[];
  append: (steps: Step[]) => void;
  zh: boolean;
}) {
  const [mode, set] = useState<Mode>("interview"),
    [budget, limit] = useState(90),
    [skip, omit] = useState(true);
  const t = (a: string, b: string) => (zh ? b : a);
  const proposed = useMemo(
    () =>
      plan(rows, mode, budget, new Set(skip ? steps.map((s) => s.ref) : [])),
    [rows, steps, mode, budget, skip],
  );
  const candidates = rows.filter(
    (x) => !skip || !steps.some((s) => s.ref === x.id),
  );
  const refs = new Set(proposed.map((s) => s.ref));
  const names = rows.filter((r) => refs.has(r.id)).map((r) => key(r));
  return (
    <details>
      <summary>
        <WandSparkles /> {t("Plan a tour", "自动编排导览")}
      </summary>
      <p>
        {t(
          "Offline · complete cases from current results, prioritizing different repositories.",
          "离线编排 · 仅选时长内的完整案例，优先覆盖不同仓库。",
        )}
      </p>
      <select
        aria-label={t("Audience", "讲解模式")}
        value={mode}
        onChange={(e) => set(e.target.value as Mode)}
      >
        <option value="brief">
          {t("Brief · record and result", "速览 · 记录和结果")}
        </option>
        <option value="interview">
          {t(
            "Interview · problem, change and checks",
            "面试 · 问题、改动与验证",
          )}
        </option>
        <option value="technical">
          {t("Technical · include commit details", "技术深讲 · 展开提交")}
        </option>
      </select>
      <select
        aria-label={t("Time limit", "时长上限")}
        value={budget}
        onChange={(e) => limit(+e.target.value)}
      >
        {[30, 60, 90, 180, 300].map((n) => (
          <option key={n} value={n}>
            {n}s
          </option>
        ))}
      </select>
      <label>
        <input type="checkbox" checked={skip} onChange={() => omit(!skip)} />
        {t("Skip records already used", "跳过已使用的记录")}
      </label>
      <p>
        {refs.size} {t("cases", "案例")} · {proposed.length}{" "}
        {t("scenes", "镜头")} · {proposed.reduce((n, s) => n + s.seconds, 0)}s
      </p>
      <small>
        {names.join(" · ") ||
          t("Increase time or adjust filters.", "请增加时长或调整筛选。")}
      </small>
      <button
        disabled={!refs.size}
        onClick={() =>
          append(proposed.map((s) => ({ ...s, id: crypto.randomUUID() })))
        }
      >
        {t("Append for review", "追加到待审草稿")}
      </button>
      {model && (
        <Director
          key={JSON.stringify([
            mode,
            budget,
            skip,
            version,
            candidates.map((x) => x.id),
          ])}
          model={model}
          version={version}
          rows={candidates}
          mode={mode}
          budget={budget}
          append={append}
          zh={zh}
        />
      )}
    </details>
  );
}
