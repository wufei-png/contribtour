import React, { useRef, useState, useEffect } from "react";
import { AudioLines } from "lucide-react";
import { syncStep } from "../../packages/player/sync.ts";
import type { Tour } from "../../packages/core/index.ts";
export function BatchVoice({
  tour,
  zh,
  apply,
  pause,
}: {
  tour: Tour;
  zh: boolean;
  apply: (tour: Tour) => void;
  pause: () => void;
}) {
  const t = (a: string, b: string) => (zh ? b : a);
  const [status, set] = useState(""),
    [busy, wait] = useState(false);
  const pending = useRef<AbortController | null>(null);
  useEffect(() => {
    set("");
    return () => pending.current?.abort();
  }, [tour]);
  const lang = zh ? "zh" : "en";
  const queue = tour.steps
    .filter((s) =>
      zh ? s.zh?.trim() && !s.audioZh : s.text.trim() && !s.audioEn,
    )
    .slice(0, 12);
  async function run() {
    const ctl = new AbortController();
    pending.current = ctl;
    wait(true);
    pause();
    const steps = tour.steps.slice();
    try {
      for (const [i, s] of queue.entries()) {
        set(i + 1 + " / " + queue.length);
        const response = await fetch("/voice", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: AbortSignal.any([ctl.signal, AbortSignal.timeout(120000)]),
          body: JSON.stringify({
            language: lang,
            text: zh ? s.zh : s.text,
            rate: 165,
            sync: true,
          }),
        });
        if (!response.ok) throw Error();
        steps[steps.indexOf(s)] = syncStep(s, lang, await response.json());
        ctl.signal.throwIfAborted();
      }
      apply({ ...tour, steps });
    } catch {
      set(
        ctl.signal.aborted
          ? t("Stopped", "已停止")
          : t("Cannot sync. Draft unchanged.", "合成失败，原草稿保留。"),
      );
    } finally {
      wait(false);
    }
  }
  return (
    <details>
      <summary>
        <AudioLines /> {t("Sync unvoiced scenes", "补齐配音与字幕")} ·{" "}
        {lang.toUpperCase()}
      </summary>
      <p>
        {t(
          "Up to 12 scenes per run. Uses local voices and measured sentence lengths. Keeps manual captions and existing recordings. Extends short shots. Absolute music stays fixed.",
          "每次最多 12 步。使用本机语音按句计时，保留已有录音和人工字幕。短镜头自动延长，跨镜头音乐起点不变。",
        )}
      </p>
      {busy ? (
        <button onClick={() => pending.current?.abort()}>
          {t("Stop", "停止")}
        </button>
      ) : (
        <button disabled={!queue.length} onClick={run}>
          {t("Generate and align", "生成并同步")} · {queue.length}
        </button>
      )}{" "}
      <small>{status}</small>
    </details>
  );
}
