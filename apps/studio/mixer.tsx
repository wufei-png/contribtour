import { SlidersVertical, AudioLines } from "lucide-react";
import React, { useState } from "react";
import { validAudio, type Clip } from "../../packages/player/media.ts";
export function Mixer({
  tracks = [],
  duration,
  change,
  zh,
}: {
  tracks?: Clip[];
  duration: number;
  change: (tracks: Clip[]) => void;
  zh: boolean;
}) {
  const t = (a: string, b: string) => (zh ? b : a);
  const [name, type] = useState("");
  return (
    <details className="mixer">
      <summary>
        <SlidersVertical /> {t("Timeline audio", "跨镜头音轨")} ·{" "}
        {tracks.length}/16
      </summary>
      <small>
        {t(
          "Seconds from tour start. Reordering scenes keeps audio in place.",
          "从导览起点计秒，调整镜头顺序不移动音轨。",
        )}
      </small>
      {tracks.map((clip, i) => {
        const patch = (p: Partial<Clip>) =>
          change(tracks.map((c, j) => (j === i ? { ...c, ...p } : c)));
        return (
          <fieldset key={i}>
            <legend>
              <AudioLines /> {i + 1}
            </legend>
            <input
              aria-label={t("Audio filename", "音频文件名")}
              placeholder="music.mp3"
              value={clip.file}
              onChange={(e) => patch({ file: e.target.value })}
            />
            <div
              style={{
                overflow: "hidden",
                background: "var(--wash)",
                borderRadius: 6,
              }}
            >
              <div
                style={{
                  marginLeft: (100 * clip.start) / duration + "%",
                  width: (100 * clip.length) / duration + "%",
                  background: clip.muted ? "var(--line)" : "var(--accent)",
                  height: 12,
                }}
              />
            </div>
            <input
              type="range"
              aria-label={t("Move track", "移动音轨")}
              min="0"
              max={Math.max(0, duration - 0.1)}
              step=".1"
              value={clip.start}
              onChange={(e) => patch({ start: +e.target.value })}
            />
            {(["start", "length", "offset", "fade", "gain"] as const).map(
              (k, j) => (
                <label key={k}>
                  {zh ? ["开始", "时长", "素材入点", "淡入淡出", "音量"][j] : k}
                  <input
                    type="number"
                    min={k === "length" ? 0.1 : 0}
                    max={
                      k === "gain"
                        ? 1
                        : k === "fade"
                          ? clip.length / 2
                          : k === "start"
                            ? duration - 0.1
                            : undefined
                    }
                    step=".1"
                    value={clip[k]}
                    onChange={(e) => patch({ [k]: +e.target.value })}
                  />
                </label>
              ),
            )}
            <button
              aria-pressed={clip.muted}
              onClick={() => patch({ muted: !clip.muted })}
            >
              {clip.muted ? t("Unmute", "取消静音") : t("Mute", "静音")}
            </button>
            <button onClick={() => change(tracks.filter((_, j) => j !== i))}>
              {t("Remove track", "移除音轨")}
            </button>
          </fieldset>
        );
      })}
      <label>
        {t("New track filename", "新音轨文件名")}{" "}
        <input
          value={name}
          placeholder="music.mp3"
          onChange={(e) => type(e.target.value)}
        />
      </label>
      <button
        disabled={tracks.length >= 16 || !validAudio(name)}
        onClick={() => {
          change([
            ...tracks,
            {
              file: name,
              start: 0,
              length: duration,
              offset: 0,
              fade: 0,
              gain: 0.25,
              muted: false,
            },
          ]);
          type("");
        }}
      >
        {t("Add track", "添加音轨")}
      </button>
      {name && !validAudio(name) && (
        <p role="alert">
          {t(
            "Use letters, digits, - or _ and an mp3, wav, ogg or m4a extension.",
            "请使用英文字母、数字、短横线或下划线，以及 mp3、wav、ogg 或 m4a 扩展名。",
          )}
        </p>
      )}
    </details>
  );
}
