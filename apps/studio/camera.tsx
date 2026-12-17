import React from "react";
import { Camera, Scissors } from "lucide-react";
import type { Step, Tour } from "../../packages/core/index.ts";
import {
  retime,
  splitShot,
  type Frame,
} from "../../packages/player/editing.ts";
export function CameraEditor({
  tour,
  index,
  elapsed,
  edit,
  seek,
  patch,
  zh,
  notify,
}: {
  tour: Tour;
  index: number;
  elapsed: number;
  edit: (tour: Tour, index?: number) => void;
  seek: (ms: number) => void;
  patch: (p: Partial<Step>) => void;
  zh: boolean;
  notify: (s: string) => void;
}) {
  const t = (a: string, b: string) => (zh ? b : a);
  const s = tour.steps[index],
    track = s.cameraKeys || [],
    at = Math.round(elapsed / 100) / 10;
  const frame = track.find((c) => c.at === at);
  function update(delta: Partial<Frame>) {
    const next = { at, x: 0, y: 0, scale: 1, ...frame, ...delta };
    patch({
      cameraKeys: [...track.filter((c) => c !== frame), next].sort(
        (a, b) => a.at - b.at,
      ),
    });
  }
  function scale(r: number) {
    try {
      edit(retime(tour, r));
    } catch {
      notify(t("Check duration limits", "时长超出限制"));
    }
  }
  return (
    <details>
      <summary>
        <Camera /> {t("Camera keyframes & timing", "镜头关键帧与时序")} ·{" "}
        {track.length}/32
      </summary>
      <div className="row">
        {track.map((c) => (
          <button
            key={c.at}
            aria-pressed={frame === c}
            onClick={() => seek(c.at * 1000)}
          >
            {c.at.toFixed(1)}s
          </button>
        ))}
      </div>
      {frame ? (
        <>
          {(["x", "y", "scale"] as const).map((key, i) => (
            <label key={key}>
              {[t("Pan", "水平"), t("Tilt", "垂直"), t("Scale", "缩放")][i]} ·{" "}
              {frame[key]}
              <input
                type="range"
                min={[-70, -50, 0.7][i]}
                max={[70, 50, 1.8][i]}
                step={i === 2 ? 0.05 : 1}
                value={frame[key]}
                onChange={(e) => update({ [key]: +e.target.value })}
              />
            </label>
          ))}
          <button
            onClick={() =>
              patch({ cameraKeys: track.filter((c) => c !== frame) })
            }
          >
            {t("Delete keyframe", "删除关键帧")}
          </button>
        </>
      ) : (
        <button
          disabled={track.length >= 32 || at > s.seconds}
          onClick={() => update({})}
        >
          {t("Keyframe at", "添加关键帧")} {at.toFixed(1)}s
        </button>
      )}
      <button
        disabled={
          at < 1 || s.seconds - at < 1 || !!(s.music || s.audioEn || s.audioZh)
        }
        onClick={() =>
          edit(
            {
              ...tour,
              steps: tour.steps.flatMap((x, i) =>
                i === index ? splitShot(x, at, crypto.randomUUID()) : [x],
              ),
            },
            index + 1,
          )
        }
      >
        <Scissors /> {t("Split silent shot", "拆分无录音镜头")}
      </button>
      <p>
        {t(
          "Retime all cues and cuts. Audio files retain their speed and may be cut short.",
          "整体调整字幕、镜头与音轨切点。音频不变速，缩短后可能截断。",
        )}
      </p>
      <button onClick={() => scale(0.9)}>−10%</button>
      <button onClick={() => scale(1.1)}>+10%</button>
    </details>
  );
}
