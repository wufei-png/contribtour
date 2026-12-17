import type { Activity, Tour, Step } from "../core/index.ts";
import { key } from "../core/index.ts";
export function changeOrder(t: Tour, from: number, to: number) {
  const steps = t.steps.slice();
  if (to >= 0 && to < steps.length)
    steps.splice(to, 0, ...steps.splice(from, 1));
  return { ...t, steps };
}
export function timeline(seconds: number, speed: number, duration?: number) {
  return ((duration ?? seconds) * 1000) / speed;
}
export function facts(x: Activity): Step[] {
  const issue = x.issues[0];
  return [
    { text: x.title, zh: x.title, source: x.url },
    ...(issue
      ? [
          {
            text: issue.name + " · " + issue.title,
            zh: issue.name + " · " + issue.title,
            source: issue.url,
          },
        ]
      : []),
    ...x.evidence
      .slice(0, 2)
      .map((e) => ({ text: e.label, zh: e.label, source: e.url })),
    {
      text:
        x.state +
        " · " +
        key(x) +
        (issue
          ? issue.direct
            ? " · Closure confirmed"
            : " · Closure by this PR unconfirmed"
          : ""),
      zh:
        x.state +
        " · " +
        key(x) +
        (issue
          ? issue.direct
            ? " · 直接关闭已核实"
            : " · 未核实直接关闭"
          : ""),
      source: x.url,
    },
  ].map((s, i) => ({ ...s, id: "fact" + i, seconds: 8, ref: x.id }));
}
export function validate(t: Tour, items: Activity[]) {
  if (
    !t ||
    typeof t.id !== "string" ||
    !/^[\w-]{1,120}$/.test(t.id) ||
    typeof t.title !== "string" ||
    !t.title.trim() ||
    !Number.isSafeInteger(t.version) ||
    t.version < 1 ||
    !Array.isArray(t.steps) ||
    !t.steps.length
  )
    throw Error("Invalid tour");
  const ids = new Set<string>();
  for (const s of t.steps) {
    const item = items.find((x) => x.id === s.ref);
    if (
      !item ||
      typeof s.id !== "string" ||
      !s.id ||
      ids.has(s.id) ||
      typeof s.text !== "string" ||
      !s.text.trim() ||
      (s.zh != null && typeof s.zh !== "string") ||
      !Number.isFinite(s.seconds) ||
      s.seconds < 1 ||
      s.seconds > 600
    )
      throw Error("Invalid step or missing evidence");
    if (
      s.source != null &&
      s.source !== "" &&
      ![
        item.url,
        ...item.evidence.map((e) => e.url),
        ...item.issues.map((e) => e.url),
      ].includes(s.source as string)
    )
      throw Error("Unknown citation");
    ids.add(s.id);
  }
}
export function project(t: Tour, items: Activity[]): Tour {
  validate(t, items);
  return {
    id: t.id,
    title: t.title,
    version: t.version,
    steps: t.steps.map(
      ({ id, text, zh, seconds, ref, source, fingerprint }) => ({
        fingerprint:
          typeof fingerprint === "string" && /^[0-9a-f]{1,8}$/.test(fingerprint)
            ? fingerprint
            : undefined,
        id,
        text,
        zh,
        seconds,
        ref,
        source,
      }),
    ),
  };
}

// A change detector, never an authorization token.
export function basis(r: Activity) {
  const text = JSON.stringify([
    r.id,
    r.state,
    r.title,
    r.actors,
    r.issues,
    r.evidence,
  ]);
  let h = 2166136261;
  for (let i = 0; i < text.length; i++)
    h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return (h >>> 0).toString(16);
}
