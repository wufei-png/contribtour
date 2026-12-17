import type { Step } from "../core/index.ts";
import { sentences } from "./claims.ts";
import { validAudio } from "./media.ts";
export type Timings = { en?: number[]; zh?: number[] };
export function voiceTimes(s: Step) {
  if (s.voiceTimes === undefined) return;
  const times: Timings = {};
  for (const lang of ["en", "zh"] as const) {
    const points = s.voiceTimes[lang];
    if (!points) continue;
    if (
      !Array.isArray(points) ||
      !points.length ||
      points[0] !== 0 ||
      !validAudio(lang === "en" ? s.audioEn : s.audioZh) ||
      points.length !== sentences(lang === "en" ? s.text : s.zh || "").length ||
      points.some(
        (v, i) =>
          !Number.isFinite(v) || v >= s.seconds || (i && v <= points[i - 1]),
      )
    )
      throw Error("Invalid voice timing");
    times[lang] = points;
  }
  return times;
}
export function syncStep(
  s: Step,
  lang: "en" | "zh",
  audio: { file: string; duration: number; starts: number[] },
) {
  if (
    !Number.isFinite(audio.duration) ||
    audio.duration <= 0 ||
    audio.duration > 599
  )
    throw Error("Invalid recording");
  const seconds = Math.max(
    s.seconds,
    Math.ceil((audio.duration + 0.25) * 10) / 10,
  );
  const next = {
    ...s,
    [lang === "zh" ? "audioZh" : "audioEn"]: audio.file,
    seconds,
    voiceTimes: { ...s.voiceTimes, [lang]: audio.starts },
    cameraKeys: s.cameraKeys?.map((c) => ({
      ...c,
      at: (c.at * seconds) / s.seconds,
    })),
  };
  voiceTimes(next);
  return next;
}
