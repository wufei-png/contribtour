import { Mic } from "lucide-react";
import React, { useState, useRef, useEffect } from "react";
import type { Step } from "../../packages/core/index.ts";
import { validAudio } from "../../packages/player/media.ts";
export function VoicePanel({
  step,
  zh,
  patch,
}: {
  step: Step;
  zh: boolean;
  patch: (changes: Partial<Step>) => void;
}) {
  const t = (a: string, b: string) => (zh ? b : a);
  const [rate, speed] = useState(165),
    [busy, wait] = useState(false),
    [failed, fail] = useState(false),
    [result, set] = useState<{
      file: string;
      cached: boolean;
      language: string;
    }>();
  const pending = useRef<AbortController | null>(null);
  useEffect(() => () => pending.current?.abort(), []);
  async function generate(language: string) {
    const request = new AbortController();
    pending.current = request;
    wait(true);
    fail(false);
    set(undefined);
    try {
      const res = await fetch("/voice", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: language === "zh" ? step.zh : step.text,
          language,
          rate,
        }),
        signal: AbortSignal.any([request.signal, AbortSignal.timeout(80000)]),
      });
      const data = await res.json();
      if (!res.ok || !validAudio(data.file)) throw Error();
      if (!request.signal.aborted) set({ ...data, language });
    } catch {
      if (!request.signal.aborted) fail(true);
    } finally {
      wait(false);
    }
  }
  return (
    <details>
      <summary>
        <Mic /> {t("Generate offline narration", "生成离线旁白")}
      </summary>
      <p>
        {t(
          "Uses macOS voices. Review before attaching. Attaching replaces the language track. Audio ends at the scene cut.",
          "使用 macOS 系统语音。试听后再替换对应语言的音轨，镜头结束会截断声音。",
        )}
      </p>
      <label>
        {t("Speech rate", "语速")}
        <select
          value={rate}
          disabled={busy}
          onChange={(e) => {
            speed(+e.target.value);
            set(undefined);
          }}
        >
          {[135, 165, 195].map((n) => (
            <option key={n}>{n}</option>
          ))}
        </select>
      </label>
      <button
        disabled={busy || !step.text.trim()}
        onClick={() => generate("en")}
      >
        English · Samantha
      </button>
      <button
        disabled={busy || !step.zh?.trim()}
        onClick={() => generate("zh")}
      >
        中文 · Tingting
      </button>
      {busy && <p>{t("Generating…", "生成中…")}</p>}
      {failed && (
        <p role="alert">
          {t(
            "Check installed voice, length (1500 max) or busy Studio.",
            "请检查语音是否安装、文案是否超过 1500 字，或稍后重试。",
          )}
        </p>
      )}
      {result && (
        <div>
          <small>
            {result.cached
              ? t("Cached audio", "已复用缓存")
              : t("New audio", "新录音")}
          </small>
          <audio
            style={{ width: "100%" }}
            controls
            src={"/preview/audio/" + result.file}
          />
          <button
            onClick={() =>
              patch(
                result.language === "zh"
                  ? { audioZh: result.file }
                  : { audioEn: result.file },
              )
            }
          >
            {t("Attach narration", "使用这段旁白")}
          </button>
        </div>
      )}
    </details>
  );
}
