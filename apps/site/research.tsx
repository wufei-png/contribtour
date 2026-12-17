import { Workflow, ExternalLink } from "lucide-react";
import React, { useMemo, useState } from "react";
import { paths } from "../../packages/core/research.ts";
import { key, type Activity } from "../../packages/core/index.ts";
import { evidenceLine, tool } from "../../packages/core/tools.ts";
export function Research({
  rows,
  network,
  seedId,
  zh,
  compare,
  ask,
  question,
}: {
  rows: Activity[];
  network: boolean;
  seedId: string;
  zh: boolean;
  compare: (ids: string[]) => void;
  ask?: (ids: string[], agent?: boolean) => void;
  question: string;
}) {
  const t = (en: string, cn: string) => (zh ? cn : en);
  const [step, move] = useState(0),
    [seed, set] = useState(seedId),
    [picks, pick] = useState<string[]>([]);
  const candidates = useMemo(
    () => (step ? paths(rows, seed, network) : []),
    [step, seed, rows, network],
  );
  const selected = rows.filter(
    (r) =>
      r.id === seed ||
      (picks.includes(r.id) && candidates.some((x) => x.row.id === r.id)),
  );
  const ids = selected.map((x) => x.id);
  const labels: Record<string, string> = {
    issue: t("Shared issue", "同一 Issue"),
    topic: t("Rule-based topic", "相同规则主题"),
    actor: t("Participant", "共同参与者"),
    repo: t("Repository", "同一仓库"),
  };
  if (!rows.length) return null;
  return (
    <details
      onToggle={(e) => {
        if (!e.currentTarget.open) {
          move(0);
          pick([]);
        }
      }}
    >
      <summary>
        <Workflow /> {t("Guided research", "分步研究")} · {step + 1}/3
      </summary>
      <p>
        {t("Current scope", "当前范围")} · {rows.length}{" "}
        {t("records · choose up to five", "条记录 · 最多选择五条")}
      </p>
      {step === 0 ? (
        <>
          <select
            style={{ maxWidth: "100%" }}
            aria-label={t("Starting record", "起始记录")}
            value={seed}
            onChange={(e) => {
              set(e.target.value);
              pick([]);
            }}
          >
            {rows.map((r) => (
              <option key={r.id} value={r.id}>
                {key(r)} · {r.title}
              </option>
            ))}
          </select>
          <button onClick={() => move(1)}>
            {t("Find connections", "查找关联")}
          </button>
        </>
      ) : step === 1 ? (
        <>
          <p>
            {t(
              "Related records are leads only. Change filters before starting to expand scope.",
              "关联仅作线索。要扩大范围，请先调整筛选或解除单条限定。",
            )}
          </p>
          {candidates.map(({ row, reasons }) => (
            <label key={row.id} style={{ display: "block" }}>
              <input
                type="checkbox"
                checked={picks.includes(row.id)}
                disabled={picks.length >= 4 && !picks.includes(row.id)}
                onChange={() =>
                  pick(
                    picks.includes(row.id)
                      ? picks.filter((id) => id !== row.id)
                      : [...picks, row.id],
                  )
                }
              />
              {key(row)} · {reasons.map((k) => labels[k]).join(" / ")}
            </label>
          ))}
          <button onClick={() => move(2)}>
            {t("Calculate & inspect", "计算与核对")}
          </button>
        </>
      ) : (
        <>
          <p>{tool("/stats", selected, zh)?.answer}</p>
          {selected.map((r) => (
            <p key={r.id}>
              {evidenceLine(r, zh)}{" "}
              {r.url && (
                <a href={r.url} target="_blank" rel="noreferrer">
                  GitHub <ExternalLink />
                </a>
              )}
            </p>
          ))}
          <button onClick={() => compare(ids)}>
            {t("Open comparison", "打开对照表")}
          </button>
          {ask && (
            <button disabled={!question.trim()} onClick={() => ask(ids, true)}>
              {t(
                "Agent research · up to 2 model calls, 4 tools, 30 s",
                "智能研究 · 最多 2 次推理、4 个只读工具、30 秒",
              )}
            </button>
          )}
          {ask && (
            <button disabled={!question.trim()} onClick={() => ask(ids)}>
              {t(
                "Ask once using selected records · enter question above",
                "使用所选记录提问一次 · 在上方输入问题",
              )}
            </button>
          )}
        </>
      )}
      {step > 0 && (
        <button onClick={() => move(step - 1)}>{t("Back", "上一步")}</button>
      )}
    </details>
  );
}
