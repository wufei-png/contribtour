import { voiceTimes } from "./sync.ts";
import { cameraTrack } from "./editing.ts";
import { anchors } from "./claims.ts";
import { captions } from "./captions.ts";
import { clips, validAudio } from "./media.ts";
import type { Activity, Tour, Step } from "../core/index.ts";
import { key, closedBy } from "../core/index.ts";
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
  const commit =
    x.evidence.find((e) => e.label.startsWith("Commit ")) ??
    x.evidence.find((e) => !e.label.startsWith("Merged "));
  const check =
    x.evidence.find((e) => e.label.startsWith("GitHub check")) ??
    x.evidence.find((e) => e.label.includes("test"));
  const state = x.state + " · " + key(x);
  const commits = x.evidence.filter((e) => e.authors?.length).slice(0, 4);
  return [
    {
      text: x.title,
      source: x.url,
      scene: x.kind === "issue" ? "problem" : "record",
    },
    ...(issue
      ? [
          {
            text: issue.name + " · " + issue.title,
            source: issue.url,
            scene: "problem",
          },
        ]
      : []),
    ...(commits.length ? commits : commit ? [commit] : []).map((e) => ({
      text: [e.label, ...(e.authors || []).map((n) => "@" + n)].join(" · "),
      source: e.url,
      scene: "change",
    })),
    ...(check && commit !== check
      ? [{ text: check.label, source: check.url, scene: "test" }]
      : []),
    {
      text:
        state +
        (issue
          ? closedBy(x, issue)
            ? " · Closure confirmed"
            : " · Closure by this PR unconfirmed"
          : ""),
      zh:
        state +
        (issue
          ? closedBy(x, issue)
            ? " · 直接关闭已核实"
            : " · 未核实直接关闭"
          : ""),
      source: x.url,
      scene: "result",
    },
  ].map((s, i) => ({
    ...s,
    provenance: "record" as const,
    id: "fact" + i,
    seconds: 8,
    ref: x.id,
  }));
}
export const scenes = [
  "record",
  "problem",
  "change",
  "test",
  "result",
] as const;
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
  clips(
    t.mixClips,
    t.steps.reduce((n, s) => n + s.seconds, 0),
  );
  const ids = new Set<string>();
  for (const s of t.steps) {
    const item = items.find((x) => x.id === s.ref);
    if (
      !item ||
      (s.scene !== undefined && !scenes.some((k) => k === s.scene)) ||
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
    cameraTrack(s.cameraKeys, s.seconds);
    anchors(s);
    voiceTimes(s);
    if (!available(s, item)) throw Error("Unknown citation");
    if (
      s.provenance !== undefined &&
      !["record", "author", "analysis", "unknown"].includes(s.provenance)
    )
      throw Error("Invalid provenance");
    if (
      s.revision !== undefined &&
      (typeof s.revision !== "string" || !/^[a-f0-9]{1,8}$/.test(s.revision))
    )
      throw Error("Invalid revision");
    if (
      s.expectation !== undefined &&
      !expectations.some((x) => x === s.expectation)
    )
      throw Error("Invalid condition");
    if (
      s.branch !== undefined &&
      (s.branch === s.id || !t.steps.some((x) => x.id === s.branch))
    )
      throw Error("Broken branch");
    if (
      s.zoom !== undefined &&
      (!Number.isFinite(s.zoom) || s.zoom < 0.8 || s.zoom > 1.6)
    )
      throw Error("Invalid zoom");
    for (const gain of [s.musicGain, s.voiceGain])
      if (
        gain !== undefined &&
        (!Number.isFinite(gain) || gain < 0 || gain > 1)
      )
        throw Error("Invalid track gain");
    if (
      s.musicStart !== undefined &&
      (!Number.isFinite(s.musicStart) ||
        s.musicStart < 0 ||
        s.musicStart >= s.seconds)
    )
      throw Error("Invalid music start");
    for (const name of [s.audioEn, s.audioZh, s.music])
      if (name !== undefined && !validAudio(name))
        throw Error("Invalid audio filename");
    captions(s.timedText, s.seconds, s.excerpt);
    ids.add(s.id);
  }
}
export function project(t: Tour, items: Activity[]): Tour {
  validate(t, items);
  return {
    ...(t.mixClips?.length
      ? {
          mixClips: clips(
            t.mixClips,
            t.steps.reduce((n, s) => n + s.seconds, 0),
          )?.filter((c) => !c.muted && c.gain > 0),
        }
      : {}),
    id: t.id,
    title: t.title,
    version: t.version,
    steps: t.steps.map((step) => {
      const {
        id,
        text,
        zh,
        seconds,
        ref,
        source,
        fingerprint,
        scene,
        citations,
        provenance,
        branch,
        timedText,
        excerpt,
        music,
        musicGain,
        musicStart,
        voiceGain,
        audioEn,
        audioZh,
        zoom,
        expectation,
        revision,
      } = step;
      return {
        cameraKeys: cameraTrack(step.cameraKeys, seconds),
        voiceTimes: voiceTimes(step),
        anchors: anchors(step),
        timedText: captions(timedText, seconds, excerpt),
        excerpt,
        citations,
        provenance,
        branch,
        music,
        musicGain,
        musicStart,
        voiceGain,
        audioEn,
        audioZh,
        zoom,
        expectation,
        revision,
        scene,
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
      };
    }),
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
  return hash(text);
}
function hash(text: string) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++)
    h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return (h >>> 0).toString(16);
}

export function available(s: Step, r: Activity) {
  const allowed = new Set([
    r.url,
    ...r.issues.map((x) => x.url),
    ...r.evidence.map((x) => x.url),
  ]);
  return (
    (!s.anchors ||
      (Array.isArray(s.anchors) &&
        s.anchors.every((a) => !a.url || allowed.has(a.url)))) &&
    (s.source === undefined || s.source === "" || allowed.has(s.source)) &&
    (s.citations === undefined ||
      (Array.isArray(s.citations) &&
        s.citations.every((url) => !!url && allowed.has(url))))
  );
}
export function revision(s: Step, r: Activity) {
  const refs = [
    ...new Set([
      s.source || r.url,
      ...(s.citations || []),
      ...(s.anchors || []).map((a) => a.url).filter(Boolean),
    ]),
  ];
  // A primary record can support any part of a narrative. Narrower anchors
  // invalidate independently, even when other checks on the PR change.
  return hash(
    JSON.stringify([
      s.text,
      s.zh,
      s.provenance,
      ...(s.voiceTimes ? [voiceTimes(s)] : []),
      ...(s.cameraKeys?.length ? [cameraTrack(s.cameraKeys, s.seconds)] : []),
      ...(s.anchors?.length ? [anchors(s)] : []),
      s.scene,
      ...(s.excerpt || s.timedText?.length
        ? [s.excerpt, captions(s.timedText, s.seconds, s.excerpt)]
        : []),
      ...(s.music || s.voiceGain != null
        ? [s.music, s.musicGain, s.musicStart, s.voiceGain]
        : []),
      ...(s.audioEn || s.audioZh ? [s.audioEn, s.audioZh] : []),
      ...(s.expectation ? [s.expectation] : []),
      refs.map((url) =>
        url === r.url
          ? basis(r)
          : [
              url,
              r.issues.filter((x) => x.url === url),
              r.evidence.filter((x) => x.url === url),
            ],
      ),
    ]),
  );
}
export function outdated(s: Step, r: Activity) {
  return (
    !available(s, r) ||
    conflict(s, r) ||
    (s.revision
      ? s.revision !== revision(s, r)
      : Boolean(s.fingerprint && s.fingerprint !== basis(r)))
  );
}

export const expectations = [
  "merged",
  "closedByPR",
  "checksPassed",
  "releaseAncestor",
] as const;
export function conflict(s: Step, r: Activity) {
  if (
    s.anchors?.some(
      (a) =>
        a.expectation &&
        ((a.expectation === "merged" && a.url !== r.url) ||
          conflict(
            {
              ...s,
              anchors: undefined,
              expectation: a.expectation,
              source: a.url,
            },
            r,
          )),
    )
  )
    return true;
  switch (s.expectation) {
    case "merged":
      return r.kind !== "pr" || r.state !== "MERGED";
    case "closedByPR":
      return (
        r.kind !== "pr" ||
        r.state !== "MERGED" ||
        !r.issues.some(
          (i) => i.url === s.source && i.direct && i.state === "CLOSED",
        )
      );
    case "checksPassed":
      return !r.evidence.some(
        (e) =>
          e.url === s.source &&
          e.check === "SUCCESS" &&
          e.sha &&
          (!r.head || e.sha === r.head),
      );
    case "releaseAncestor":
      return !r.evidence.some(
        (e) =>
          e.url === s.source &&
          e.label.startsWith("Release ancestry · ") &&
          e.sha,
      );
    default:
      return false;
  }
}
