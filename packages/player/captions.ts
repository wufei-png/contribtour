import { sentences } from "./claims.ts";
export type Caption = { at: number; text: string; zh: string; line: number };
export function captions(
  input: Caption[] | undefined,
  seconds: number,
  snippet?: string,
) {
  if (
    snippet !== undefined &&
    (typeof snippet !== "string" || snippet.length > 6000)
  )
    throw Error("Invalid code excerpt");
  if (input === undefined) return;
  if (!Array.isArray(input) || input.length > 120)
    throw Error("Invalid captions");
  const lines = snippet?.split("\n").length ?? 0;
  return input.map(({ at, text, zh, line }, i) => {
    if (
      !Number.isFinite(at) ||
      at < 0 ||
      at >= seconds ||
      (i && at <= input[i - 1].at) ||
      typeof text !== "string" ||
      typeof zh !== "string" ||
      text.length > 500 ||
      zh.length > 500 ||
      !Number.isInteger(line) ||
      line < 0 ||
      line > lines
    )
      throw Error("Invalid subtitle timing or highlighted line");
    return { at, text, zh, line };
  });
}
export function captionAt(
  s: {
    voiceTimes?: import("./sync.ts").Timings;
    timedText?: Caption[];
    text: string;
    zh?: string;
  },
  ms: number,
  zh: boolean,
) {
  const points = zh ? s.voiceTimes?.zh : s.voiceTimes?.en;
  if (points?.length && !s.timedText?.length) {
    const i = points.findLastIndex((at) => at * 1000 <= ms);
    return { text: sentences(zh ? s.zh || "" : s.text)[i] || s.text, line: 0 };
  }
  const c = s.timedText?.findLast((x) => x.at * 1000 <= ms);
  return {
    text: (zh && c?.zh) || c?.text || (zh && s.zh) || s.text,
    line: c?.line ?? 0,
  };
}
