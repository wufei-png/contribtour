export function validAudio(name: unknown): name is string {
  return (
    typeof name === "string" &&
    /^[a-zA-Z0-9_-]{1,96}\.(mp3|wav|ogg|m4a)$/.test(name)
  );
}

export type Clip = {
  file: string;
  start: number;
  length: number;
  offset: number;
  gain: number;
  muted: boolean;
  fade: number;
};
export function clips(input: Clip[] | undefined, duration: number) {
  if (input === undefined) return;
  if (!Array.isArray(input) || input.length > 16) throw Error("Invalid mix");
  return input.map(({ file, start, length, offset, gain, muted, fade }) => {
    if (
      !validAudio(file) ||
      typeof muted !== "boolean" ||
      ![start, length, offset, gain, fade].every(Number.isFinite) ||
      start < 0 ||
      start >= duration ||
      length <= 0 ||
      offset < 0 ||
      gain < 0 ||
      gain > 1 ||
      fade < 0 ||
      fade > length / 2
    )
      throw Error("Invalid clip timing, file or volume");
    return { file, start, length, offset, gain, muted, fade };
  });
}
export function sample(c: Clip, seconds: number) {
  const t = seconds - c.start;
  if (c.muted || t < 0 || t >= c.length) return;
  return {
    elapsed: (t + c.offset) * 1000,
    gain:
      c.gain * (c.fade ? Math.min(1, t / c.fade, (c.length - t) / c.fade) : 1),
  };
}

// A combined overview concatenates timelines. Never let an overlong clip
// bleed into the following author's case.
export function overviewMix(
  tours: { mixClips?: Clip[]; steps: { seconds: number }[] }[],
) {
  let offset = 0;
  return tours.flatMap((t) => {
    const duration = t.steps.reduce((n, s) => n + s.seconds, 0);
    const result = (t.mixClips ?? []).map((c) => {
      const length = Math.min(c.length, duration - c.start);
      return {
        ...c,
        start: c.start + offset,
        length,
        fade: Math.min(c.fade, length / 2),
      };
    });
    offset += duration;
    return result;
  });
}
