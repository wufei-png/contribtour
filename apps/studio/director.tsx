import { Sparkles } from "lucide-react";
import React, { useState, useEffect, useRef } from "react";
import { rank } from "../../packages/core/rank.ts";
import { key, type Activity, type Step } from "../../packages/core/index.ts";
import { direct, type Mode } from "../../packages/player/plan.ts";

export function Director({
  rows,
  mode,
  budget,
  version,
  model,
  append,
  zh,
}: {
  rows: Activity[];
  mode: Mode;
  budget: number;
  version: string;
  model: string;
  append: (s: Step[]) => void;
  zh: boolean;
}) {
  const t = (a: string, b: string) => (zh ? b : a);
  const [goal, write] = useState(""),
    [busy, wait] = useState(false),
    [proposal, set] = useState<Step[]>(),
    [failed, fail] = useState(false);
  const pending = useRef<AbortController | null>(null);
  useEffect(() => () => pending.current?.abort(), []);
  const candidates = rank(rows, goal).slice(0, 5);
  const chosen = [...new Set(proposal?.map((s) => s.ref))].map((id) =>
    candidates.find((x) => x.id === id)!,
  );
  async function generate(script = false) {
    const controller = new AbortController();
    pending.current = controller;
    set(undefined);
    wait(true);
    fail(false);
    try {
      const question =
        "Plan a " +
        budget +
        "s " +
        mode +
        " tour. Cite only relevant ids in presentation order. No navigation. Goal: " +
        goal;
      const res = await fetch("/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ids: candidates.map((x) => x.id),
          question: script
            ? goal + " · " + mode + " · " + (zh ? "中文" : "English")
            : question,
          storyboard: script ? budget : undefined,
          version,
        }),
        signal: AbortSignal.any([
          controller.signal,
          AbortSignal.timeout(30000),
        ]),
      });
      const data = await res.json();
      if (!res.ok || data.action !== "none" || data.fallback || data.calculated)
        throw Error();
      const steps: Step[] = script
        ? data.steps
        : direct(candidates, data.ids, mode, budget);
      if (
        !Array.isArray(steps) ||
        !steps.length ||
        steps.some((s) => !candidates.some((x) => x.id === s.ref))
      )
        throw Error();
      if (!controller.signal.aborted) set(steps);
    } catch {
      if (!controller.signal.aborted) fail(true);
    } finally {
      if (pending.current === controller) wait(false);
    }
  }
  return (
    <details>
      <summary>
        <Sparkles /> {t("AI director", "AI 导演")} · {model}
      </summary>
      <p>
        {t(
          "Describe the audience and focus. Uses the mode and time limit above. One request sends the goal and up to five public records via the configured model.",
          "描述受众和重点，采用上方模式及时长。单次请求将目标和最多五条公开记录发给已配置的模型。",
        )}
      </p>
      <input
        aria-label={t("Tour goal", "讲解目标")}
        disabled={busy}
        maxLength={160}
        value={goal}
        onChange={(e) => {
          write(e.target.value);
          set(undefined);
          fail(false);
        }}
      />
      <small>{candidates.map(key).join(" · ")}</small>
      {busy ? (
        <button
          onClick={() => {
            pending.current?.abort();
            wait(false);
          }}
        >
          {t("Cancel", "取消")}
        </button>
      ) : (
        <button
          disabled={!goal.trim() || !candidates.length}
          onClick={() => generate()}
        >
          {t("Suggest order", "建议讲解顺序")}
        </button>
      )}
      {!busy && (
        <button
          disabled={!goal.trim() || !candidates.length}
          onClick={() => generate(true)}
        >
          {t("Draft timed script", "生成分镜文案")}
        </button>
      )}
      {proposal?.some((s) => s.provenance === "analysis") && (
        <div>
          <strong>
            {t(
              "AI draft · verify every sentence",
              "AI 草稿 · 逐句复核后再发布",
            )}
          </strong>
          {proposal.map((s) => (
            <p key={s.id}>
              {s.seconds}s · {s.text}
            </p>
          ))}
        </div>
      )}
      {failed && (
        <p role="alert">
          {t(
            "No usable plan. Increase the time limit or use the offline plan above.",
            "未得到可用方案，请增加时长或使用上方离线编排。",
          )}
        </p>
      )}
      {proposal && (
        <>
          <ol>
            {chosen.map((r) => (
              <li key={r.id}>
                {key(r)} · {r.title}
              </li>
            ))}
          </ol>
          <button
            onClick={() => {
              append(proposal.map((s) => ({ ...s, id: crypto.randomUUID() })));
              set(undefined);
            }}
          >
            {t("Append proposed order", "按建议顺序追加")} ·{" "}
            {proposal.reduce((a, s) => a + s.seconds, 0)}s
          </button>
        </>
      )}
    </details>
  );
}
