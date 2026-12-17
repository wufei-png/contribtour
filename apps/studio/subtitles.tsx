import { Captions, Play } from "lucide-react";
import React from "react";
import type { Step } from "../../packages/core/index.ts";
import type { Caption } from "../../packages/player/captions.ts";
export function Subtitles({
  step,
  patch,
  zh,
  elapsed,
  seek,
}: {
  step: Step;
  patch: (v: Partial<Step>) => void;
  zh: boolean;
  elapsed: number;
  seek: (ms: number) => void;
}) {
  const rows = step.timedText ?? [],
    at = Math.floor(elapsed / 100) / 10;
  const t = (a: string, b: string) => (zh ? b : a);
  const save = (c: Caption[]) =>
    patch({ timedText: c.sort((a, b) => a.at - b.at) });
  return (
    <details>
      <summary>
        <Captions /> {t("Timed subtitles & code", "分时字幕与代码")} ·{" "}
        {rows.length}
      </summary>
      <label>
        {t("Author excerpt · public on export", "作者代码片段 · 导出后公开")}
        <textarea
          maxLength={6000}
          value={step.excerpt ?? ""}
          onChange={(e) => {
            const excerpt = e.target.value;
            patch({
              excerpt,
              timedText: rows.map((c) => ({
                ...c,
                line:
                  c.line > excerpt.split("\n").length || !excerpt ? 0 : c.line,
              })),
            });
          }}
        />
      </label>
      <button
        disabled={
          rows.length >= 120 ||
          at >= step.seconds ||
          rows.some((c) => c.at === at)
        }
        onClick={() => save([...rows, { at, text: "", zh: "", line: 0 }])}
      >
        {t("Insert at playhead", "在播放头插入")} · {at}s
      </button>
      {rows.map((c, i) => {
        const update = (p: Partial<Caption>) =>
          save(rows.map((r, j) => (i === j ? { ...r, ...p } : r)));
        return (
          <fieldset key={i}>
            <button onClick={() => seek(c.at * 1000)}>
              <Play /> {c.at}s
            </button>
            <label>
              {t("Start (s)", "开始秒数")}
              <input
                type="number"
                min="0"
                max={step.seconds - 0.1}
                step=".1"
                value={c.at}
                onChange={(e) => update({ at: +e.target.value })}
              />
            </label>
            {(["text", "zh"] as const).map((k) => (
              <label key={k}>
                {k === "text" ? "English" : "中文"}
                <input
                  maxLength={500}
                  value={c[k]}
                  onChange={(e) => update({ [k]: e.target.value })}
                />
              </label>
            ))}
            {step.excerpt && (
              <label>
                {t("Highlight line · 0 off", "高亮行 · 0 关闭")}
                <input
                  type="number"
                  min="0"
                  max={step.excerpt.split("\n").length}
                  value={c.line}
                  onChange={(e) => update({ line: +e.target.value })}
                />
              </label>
            )}
            <button onClick={() => save(rows.filter((r) => r !== c))}>
              {t("Delete cue", "删除字幕")}
            </button>
          </fieldset>
        );
      })}
    </details>
  );
}
