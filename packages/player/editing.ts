import type { Step, Tour } from "../core/index.ts";
export type Frame = { at: number; x: number; y: number; scale: number };
export function cameraTrack(input: Frame[] | undefined, seconds: number) {
  if (input === undefined) return;
  if (!Array.isArray(input) || input.length > 32)
    throw Error("Invalid camera track");
  return input.map(({ at, x, y, scale }, i) => {
    if (
      ![at, x, y, scale].every(Number.isFinite) ||
      at < 0 ||
      at > seconds ||
      (i > 0 && at <= input[i - 1].at) ||
      Math.abs(x) > 70 ||
      Math.abs(y) > 50 ||
      scale < 0.7 ||
      scale > 1.8
    )
      throw Error("Invalid camera keyframe");
    return { at, x, y, scale };
  });
}
export function retime(t: Tour, ratio: number): Tour {
  if (
    !Number.isFinite(ratio) ||
    ratio <= 0 ||
    t.steps.some((s) => s.seconds * ratio < 1 || s.seconds * ratio > 600)
  )
    throw Error("Duration outside 1–600s");
  const steps = t.steps.map((s) => ({
    ...s,
    seconds: s.seconds * ratio,
    musicStart: s.musicStart === undefined ? undefined : s.musicStart * ratio,
    timedText: s.timedText?.map((c) => ({ ...c, at: c.at * ratio })),
    cameraKeys: s.cameraKeys?.map((c) => ({ ...c, at: c.at * ratio })),
  }));
  return {
    ...t,
    steps,
    mixClips: t.mixClips?.map((c) => ({
      ...c,
      start: c.start * ratio,
      length: c.length * ratio,
      fade: c.fade * ratio,
    })),
  };
}
export function splitShot(s: Step, at: number, id: string): Step[] {
  if (
    !Number.isFinite(at) ||
    at < 1 ||
    at > s.seconds - 1 ||
    s.audioEn ||
    s.audioZh ||
    s.music
  )
    throw Error("Split requires a silent step and at least 1s on each side");
  const before = {
    ...s,
    seconds: at,
    branch: undefined,
    timedText: s.timedText?.filter((c) => c.at < at),
    cameraKeys: s.cameraKeys?.filter((c) => c.at < at),
  };
  const after = {
    ...s,
    id,
    seconds: s.seconds - at,
    timedText: s.timedText
      ?.filter((c) => c.at >= at)
      .map((c) => ({ ...c, at: c.at - at })),
    cameraKeys: s.cameraKeys
      ?.filter((c) => c.at >= at)
      .map((c) => ({ ...c, at: c.at - at })),
  };
  const continued = before.timedText?.at(-1);
  if (continued && after.timedText?.[0]?.at !== 0)
    after.timedText = [{ ...continued, at: 0 }, ...(after.timedText || [])];
  return [before, after];
}
