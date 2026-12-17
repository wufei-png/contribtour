import type { Activity, Step } from "../core/index.ts";
export type Anchor = {
  lang: "text" | "zh";
  index: number;
  text: string;
  url: string;
  kind: "source" | "analysis" | "unknown";
  expectation?: Step["expectation"];
};
export function sentences(text: string) {
  return text
    .split(/(?<=[。！？])|(?<=[.!?])\s+|\n+/u)
    .map((x) => x.trim())
    .filter(Boolean);
}
export function sources(r: Activity) {
  return new Map(
    [
      ...r.evidence.map((e) => [e.url, e.label] as const),
      ...r.issues.map((i) => [i.url, i.name] as const),
      [r.url, r.repo + "#" + r.number] as const,
    ].filter(([u]) => !!u),
  );
}
export function anchors(s: Step) {
  if (s.anchors === undefined) return;
  if (!Array.isArray(s.anchors) || s.anchors.length > 200)
    throw Error("Invalid claims");
  const seen = new Set();
  return s.anchors.map(({ lang, index, text, url, kind, expectation }) => {
    const id = lang + index;
    if (
      (lang !== "text" && lang !== "zh") ||
      !Number.isSafeInteger(index) ||
      !text ||
      sentences(s[lang] || "")[index] !== text ||
      seen.has(id) ||
      typeof url !== "string" ||
      !["source", "analysis", "unknown"].includes(kind) ||
      (!url && kind !== "unknown") ||
      (expectation !== undefined &&
        (kind !== "source" ||
          !["merged", "closedByPR", "checksPassed", "releaseAncestor"].includes(
            expectation,
          )))
    )
      throw Error("Invalid sentence anchor");
    seen.add(id);
    return { lang, index, text, url, kind, expectation };
  });
}
export function retained(s: Step, changes: Partial<Step>) {
  const next = { ...s, ...changes };
  return next.anchors?.filter(
    (a) => sentences(next[a.lang] || "")[a.index] === a.text,
  );
}
