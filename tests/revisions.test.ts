import { test } from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { reconcile } from "../apps/cli/index-store.ts";
import { demo } from "../apps/cli/demo.ts";
import { answer } from "../apps/ask/service.ts";
const item = demo().items[0];
test("repeatable local sync, changed state, rollback and withdrawal", () => {
  const db = new DatabaseSync(":memory:");
  try {
    assert.equal(reconcile(db, [item], "one", "a").added, 1);
    assert.deepEqual(reconcile(db, [item], "one", "b"), {
      added: 0,
      updated: 0,
      removed: 0,
    });
    const next = { ...item, state: "OPEN", title: "Revised" };
    assert.equal(reconcile(db, [next], "two", "c").updated, 1);
    assert.throws(() => reconcile(db, [item, item], "bad", "d"));
    assert.equal(
      db.prepare("select version from watermark").get()?.version,
      "two",
    );
    assert.equal(
      db.prepare("select newState from events order by seq desc").get()
        ?.newState,
      "OPEN",
    );
    assert.equal(reconcile(db, [], "three", "e").removed, 1);
    assert.equal(db.prepare("select count(*) as n from events").get()?.n, 0);
    if (
      db.prepare("select sqlite_compileoption_used('ENABLE_FTS5') as ok").get()
        ?.ok
    )
      assert.equal(db.prepare("select count(*) as n from search").get()?.n, 0);
  } finally {
    db.close();
  }
});
test("check model and effort on the wire, refuse route drift", async () => {
  const data = {
    ...demo(),
    demo: true,
    at: "now",
    version: "abc",
    network: true,
    ask: "",
  };
  const cfg = {
    MODEL_URL: "http://127.0.0.1:3425/v1",
    MODEL: "codex/gpt-6-luna",
    MODEL_EFFORT: "medium",
    VERIFY_ROUTE: "1",
  };
  for (const route of ["codex/gpt-6-luna", "another", ""]) {
    const work = answer(
      data,
      { ids: [item.id], question: "test", version: "abc" },
      cfg,
      async () => true,
      async (_, init) => {
        const body = JSON.parse(String(init?.body));
        assert.equal(body.reasoning_effort, "medium");
        assert.equal(body.model, cfg.MODEL);
        return Response.json(
          {
            model: route,
            choices: [
              {
                message: {
                  content: JSON.stringify({
                    answer: "Test",
                    ids: [item.id],
                    action: "none",
                  }),
                },
              },
            ],
          },
          { headers: { "x-magpie-model": route } },
        );
      },
    );
    if (route === cfg.MODEL) assert.equal((await work).answer, "Test");
    else await assert.rejects(work, /route mismatch/);
  }
});

import { publish } from "../packages/core/index.ts";
import { facts, project } from "../packages/player/index.ts";
test("per-commit roles follow account exclusions and survive source projection", () => {
  const [visible] = publish(
    [
      {
        ...item,
        evidence: [
          {
            label: "Commit abc",
            url: "https://github.com/example/project/commit/abc",
            authors: ["dev", "hidden", "robot[bot]"],
          },
        ],
      },
    ],
    {
      user: "dev",
      network: true,
      excludeBots: true,
      excludedAccounts: ["hidden"],
      withdraw: [],
      ask: "",
    },
  );
  const doc = project(
    { id: "review", title: "Test", steps: facts(visible), version: 1 },
    [visible],
  );
  assert.deepEqual(visible.evidence[0].authors, ["dev"]);
  const step = doc.steps.find((s) => s.scene === "change")!;
  assert.match(step.text, /@dev/);
  assert.doesNotMatch(step.text, /hidden|bot/);
  assert.equal(step.source, visible.evidence[0].url);
});

import { available, revision, outdated } from "../packages/player/index.ts";
test("one step can cite multiple anchors; only relevant changes invalidate it", () => {
  const evidence = ["commit", "ci", "unrelated"].map((label) => ({
    label,
    url: "https://github.com/example/project/" + label,
  }));
  const row = { ...item, evidence };
  const s = {
    id: "proof",
    ref: row.id,
    text: "Verified",
    seconds: 10,
    source: evidence[0].url,
    citations: [evidence[1].url],
  };
  const doc = project(
    {
      id: "t",
      version: 1,
      title: "Test",
      steps: [{ ...s, revision: revision(s, row) }],
    },
    [row],
  );
  const step = doc.steps[0];
  assert.ok(!outdated(step, { ...row, evidence: evidence.slice(0, 2) }));
  assert.ok(
    outdated(step, {
      ...row,
      evidence: [evidence[0], { ...evidence[1], label: "failed" }],
    }),
  );
  assert.ok(outdated({ ...step, text: "Claim changed" }, row));
  assert.ok(!available(step, { ...row, evidence: [evidence[0]] }));
  assert.throws(() =>
    project(
      { ...doc, steps: [{ ...s, citations: ["https://invalid.example"] }] },
      [row],
    ),
  );
});
import { verifyRelease } from "../apps/cli/releases.ts";
import { conflict } from "../packages/player/index.ts";
test("release proof requires a published tag and a matching commit ancestor", () => {
  const sha = "a".repeat(40),
    url = "https://github.com/example/repo/releases/tag/v1";
  const api = (path: string) =>
    path.includes("/pulls/")
      ? {
          merged: true,
          node_id: item.id,
          base: { repo: { visibility: "public" } },
          merge_commit_sha: "b".repeat(40),
        }
      : path.includes("/releases/")
        ? { tag_name: "v1", published_at: "today", html_url: url }
        : path.includes("/compare/")
          ? { status: "ahead" }
          : { sha };
  const evidence = verifyRelease(item, "v1", api)!;
  const claim = {
    id: "step",
    ref: item.id,
    seconds: 5,
    text: "Included",
    source: url,
    expectation: "releaseAncestor" as const,
  };
  assert.equal(conflict(claim, item), true);
  assert.equal(conflict(claim, { ...item, evidence: [evidence] }), false);
  assert.equal(
    verifyRelease(item, "v1", (p) =>
      p.includes("/compare/") ? { status: "diverged" } : api(p),
    ),
    undefined,
  );
  assert.equal(
    verifyRelease(item, "v1", (p) =>
      p.includes("/releases/") ? { ...api(p), draft: true } : api(p),
    ),
    undefined,
  );
  assert.ok(conflict({ ...claim, expectation: "checksPassed" }, item));
});
test("approved bilingual clips round-trip; paths and remote URLs are rejected", () => {
  const step = {
    id: "audio",
    ref: item.id,
    text: "Example",
    seconds: 3,
    audioEn: "first.wav",
    audioZh: "first-zh.mp3",
  };
  const tour = { id: "clips", title: "Story", version: 1, steps: [step] };
  assert.equal(project(tour, [item]).steps[0].audioZh, step.audioZh);
  for (const audioEn of [
    "../private.wav",
    "https://remote.example/x.mp3",
    "a.js",
  ])
    assert.throws(() =>
      project({ ...tour, steps: [{ ...step, audioEn }] }, [item]),
    );
});
import { report } from "../packages/player/report.ts";
test("export omits a stale assertion and its obsolete links, retaining other sources", () => {
  const source = "https://github.com/sample/repo/pull/3";
  const url = source + "/files";
  const row = { ...item, url: source, evidence: [{ url, label: "Diff" }] };
  const base = {
    id: "a",
    ref: row.id,
    text: "Old result",
    seconds: 2,
    source: url,
  };
  const doc = {
    id: "demo",
    title: "Example",
    version: 2,
    steps: [
      { ...base, revision: "bad" },
      { ...base, id: "b", text: "Current", source, citations: [url] },
    ],
  };
  const text = report(doc, () => row, false, "now");
  assert.doesNotMatch(text, /Old result/);
  assert.match(text, /claim omitted/);
  assert.ok(text.includes("<" + url + ">"));
  assert.ok(text.includes("Current"));
  assert.doesNotMatch(
    report(doc, () => undefined, true, "now"),
    /Current|github.com/,
  );
});
