import { test } from "node:test";
import assert from "node:assert/strict";
import { clips, sample } from "../packages/player/media.ts";
test("mix uses absolute time, bounded fades and safe filenames", () => {
  const clip = {
    file: "mix.wav",
    start: 1,
    length: 6,
    offset: 2,
    gain: 0.5,
    fade: 2,
    muted: false,
  };
  assert.deepEqual(sample(clip, 2), { elapsed: 3000, gain: 0.25 });
  assert.equal(sample(clip, 7), undefined);
  assert.equal(sample({ ...clip, muted: true }, 2), undefined);
  assert.throws(() => clips([{ ...clip, file: "../a.wav" }], 10));
  assert.deepEqual(clips([Object.assign({ private: "x" }, clip)], 10), [clip]);
});
import { captions, captionAt } from "../packages/player/captions.ts";
test("timed subtitles seek in both directions and reference existing lines", () => {
  const row = { at: 2, text: "second", zh: "第二", line: 2 };
  const s = { text: "first", timedText: captions([row], 4, "a\nb") };
  assert.equal(captionAt(s, 2000, true).text, "第二");
  assert.equal(captionAt(s, 1999, false).text, "first");
  assert.throws(() => captions([row], 4, "a"));
  assert.throws(() => captions([row, row], 4, "a\nb"));
});
import { plan } from "../packages/player/plan.ts";
import { demo } from "../apps/cli/demo.ts";
import { project } from "../packages/player/index.ts";
test("plans preserve whole cases, approved scope and duration", () => {
  const rows = demo().items;
  for (const mode of ["brief", "technical", "interview"] as const) {
    const steps = plan(rows, mode, 90, new Set([rows[0].id]));
    assert.ok(steps.length && steps.every((s) => s.ref !== rows[0].id));
    assert.equal(steps.at(-1)!.scene, "result");
    assert.ok(steps.reduce((n, s) => n + s.seconds, 0) <= 90);
    project({ id: "draft", title: "Test", version: 1, steps }, rows);
  }
});
import { deviceAnswer, type Device } from "../apps/site/device.ts";
test("device prompt is scoped, cancellable and destroyed", async () => {
  const d = {
    ...demo(),
    at: "now",
    version: "1",
    demo: true,
    ask: "",
    network: false,
    partial: [],
  };
  const q = { version: "1", question: "/verify merged?", ids: ["pr101"] };
  let closed = 0;
  const api: Device = {
    create: async () => ({
      prompt: async (text) => {
        assert.deepEqual(
          JSON.parse(text).sources.map((x: { id: string }) => x.id),
          q.ids,
        );
        return '{"claim1":["yes","pr111"]}';
      },
      destroy: () => {
        closed++;
      },
    }),
  };
  const result = await deviceAnswer(
    api,
    d,
    q,
    new AbortController().signal,
    () => {},
  );
  assert.equal((await result.json()).fallback, true);
  await assert.rejects(deviceAnswer(api, d, q, AbortSignal.abort(), () => {}));
  assert.equal(closed, 1);
});
import { voiceSpec } from "../apps/studio/voice.ts";
test("offline voice cache partitions language, text and rate", () => {
  const a = { language: "en", text: "Hello", rate: 165 };
  const file = voiceSpec(a).file;
  assert.match(file, /^voice-[a-f0-9]{64}\.wav$/);
  for (const delta of [{ language: "zh" }, { text: "Hi" }, { rate: 135 }])
    assert.notEqual(voiceSpec({ ...a, ...delta }).file, file);
  assert.throws(() => voiceSpec({ ...a, language: "other" }));
});
import { stats } from "../packages/core/index.ts";
test("reopened issues do not count toward current milestones", () => {
  const r = demo().items[0];
  const issue = { ...r.issues[0], other: true, direct: true, state: "CLOSED" };
  assert.equal(
    stats([{ ...r, kind: "pr", state: "MERGED", issues: [issue] }])[5],
    1,
  );
  assert.equal(
    stats([
      {
        ...r,
        kind: "pr",
        state: "MERGED",
        issues: [{ ...issue, state: "OPEN" }],
      },
    ])[5],
    0,
  );
});
import { paths } from "../packages/core/research.ts";
test("research stays in scope and never joins empty fixture URLs", () => {
  const rows = demo().items;
  assert.deepEqual(paths(rows.slice(1), rows[0].id), []);
  assert.deepEqual(paths([rows[0]], rows[0].id), []);
  assert.ok(paths(rows, rows[0].id).every((x) => !x.reasons.includes("issue")));
  const shared = rows.slice(0, 2).map((r) => ({
    ...r,
    issues: [{ ...rows[0].issues[0], url: "https://github.com/a/b/issues/2" }],
  }));
  assert.equal(paths(shared, shared[0].id)[0].reasons[0], "issue");
});
import { overviewMix } from "../packages/player/media.ts";
test("overview trims tracks at case boundaries and excludes muted assets on export", () => {
  const d = demo();
  const clip = {
    file: "song.wav",
    start: 1,
    offset: 0,
    length: 40,
    fade: 5,
    gain: 0.2,
    muted: false,
  };
  const a = { mixClips: [clip], steps: [{ seconds: 5 }] };
  const merged = overviewMix([a, a]);
  assert.equal(merged[0].length, 4);
  assert.equal(merged[1].start, 6);
  assert.equal(merged[0].fade, 2);
  const output = project(
    { ...d.tours[0], mixClips: [{ ...clip, muted: true }] },
    d.items,
  );
  assert.deepEqual(output.mixClips, []);
});
import { direct } from "../packages/player/plan.ts";
test("director accepts only ordered in-scope unique IDs and constructs local facts", () => {
  const rows = demo().items.slice(0, 3);
  const order = rows.map((x) => x.id).reverse();
  const draft = direct(rows, order, "brief", 60);
  assert.deepEqual([...new Set(draft.map((s) => s.ref))], order);
  assert.ok(draft.every((s) => s.provenance === "record"));
  for (const ids of [[], ["outside"], [order[0], order[0]]])
    assert.throws(() => direct(rows, ids, "brief", 60));
});
