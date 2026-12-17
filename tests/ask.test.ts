import { test } from "node:test";
import assert from "node:assert/strict";
import { demo } from "../apps/cli/demo.ts";
import { answer } from "../apps/ask/service.ts";
const snapshot = {
  ...demo(),
  demo: true,
  at: "now",
  network: false,
  version: "abc",
  ask: "",
};
const cfg = { MODEL: "test", MODEL_URL: "https://model.invalid/v1" };
const input = { ids: ["pr101"], question: "explain", version: "abc" };
function provider(id: string, action = "focus") {
  return async () =>
    Response.json({
      choices: [
        {
          message: {
            content: JSON.stringify({
              ids: [id],
              answer: "See source",
              action,
            }),
          },
        },
      ],
    });
}
test("only scoped actions and citations survive", async () => {
  const out = await answer(
    snapshot,
    input,
    cfg,
    async () => true,
    provider("pr101"),
  );
  assert.equal(out.action, "focus");
  await assert.rejects(
    answer(snapshot, input, cfg, async () => true, provider("pr111")),
  );
  await assert.rejects(
    answer(snapshot, input, cfg, async () => true, provider("pr101", "exec")),
  );
});
test("budget exhaustion and stale scope prevent model calls", async () => {
  let n = 0;
  const send = async () => {
    n++;
    return new Response();
  };
  for (const body of [
    input,
    { ...input, version: "old" },
    { ...input, ids: ["private"] },
  ]) {
    await assert.rejects(
      answer(snapshot, body, cfg, async () => body !== input, send),
    );
  }
  assert.equal(n, 0);
});

import { localAnswers, pack } from "../apps/ask/service.ts";
test("local requests coalesce by question, snapshot and exact scope; failures retry", async () => {
  let calls = 0;
  const ask = localAnswers(cfg, async () => {
    calls++;
    if (calls === 1) throw Error("offline");
    return provider("pr101")();
  });
  await assert.rejects(ask(snapshot, input));
  await Promise.all([ask(snapshot, input), ask(snapshot, input)]);
  await ask(snapshot, input);
  assert.equal(calls, 2);
  await ask(snapshot, { ...input, ids: ["pr101", "pr111"] });
  await ask({ ...snapshot, version: "next" }, { ...input, version: "next" });
  assert.equal(calls, 4);
});
test("serialized input stays bounded and keeps commit evidence", () => {
  const records = snapshot.items.map((x) => ({
    ...x,
    title: "测试".repeat(200),
    evidence: [{ label: "Commit abc", url: "", authors: ["dev"] }],
  }));
  const rows = pack(records, "作者");
  assert.ok(rows.length > 0 && rows.length <= 5);
  assert.ok(Buffer.byteLength(JSON.stringify(rows)) <= 4096);
  assert.deepEqual(rows[0].evidence, [["Commit abc", "dev"]]);
});

import { tool, context } from "../packages/core/tools.ts";
test("tools count and compare only scoped activities; history cannot smuggle another id", async () => {
  const rows = snapshot.items.slice(0, 1);
  assert.match(tool("/stats", rows, false)!.answer, /1 PRs/);
  assert.equal(tool("/compare #111", rows, false)!.ids.length, 0);
  const history = [{ ids: ["pr111"], question: "other repo" }];
  assert.deepEqual(context(history, rows), []);
  let calls = 0;
  await assert.rejects(
    answer(snapshot, { ...input, history }, cfg, async () => {
      calls++;
      return true;
    }),
    /invalid scope/,
  );
  assert.equal(calls, 0);
});
import { refine } from "../apps/ask/retrieval.ts";
test("optional retrieval validates returned indices and never sends to external URLs", async () => {
  const rows = snapshot.items.slice(0, 2);
  const cfg = {
    EMBED_MODEL: "fixture",
    EMBED_URL: "http://127.0.0.1/v1",
    RERANK_URL: "http://127.0.0.1/v1",
    RERANK_MODEL: "fixture",
  };
  const mock: typeof fetch = async (url) =>
    String(url).endsWith("rerank")
      ? Response.json({ results: [{ index: 99 }] })
      : Response.json({
          data: [
            [1, 0],
            [0, 1],
            [1, 0],
          ].map((embedding, index) => ({ embedding, index })),
        });
  assert.equal((await refine(rows, "test", cfg, mock))[0], rows[1]);
  let sent = false;
  assert.deepEqual(
    await refine(
      rows,
      "test",
      { EMBED_MODEL: "test", EMBED_URL: "https://invalid.example" },
      async () => {
        sent = true;
        return new Response();
      },
    ),
    rows,
  );
  assert.equal(sent, false);
});

test("facts bypass the model and distinguish an open issue from a direct closure", () => {
  const result = tool(
    "/facts",
    [snapshot.items[0], snapshot.items.find((i) => i.id === "pr121")!],
    false,
  )!;
  assert.match(result.answer, /relay\/river#100/);
  assert.doesNotMatch(result.answer, /terra\/seed#120/);
  assert.match(result.answer, /@alex/);
});

import { parseClaims, readClaims } from "../apps/ask/claims.ts";
test("named questions map by key, not position, and never invoke actions", async () => {
  const result = await answer(
    snapshot,
    { ...input, question: "/verify merged=已合并？ | published=已发布？" },
    cfg,
    async () => true,
    async (_, init) => {
      const payload = JSON.parse(String(init?.body));
      assert.equal(payload.response_format, undefined);
      assert.deepEqual(JSON.parse(payload.messages[1].content).question, {
        merged: "已合并？",
        published: "已发布？",
      });
      return Response.json({
        choices: [
          {
            message: {
              content: JSON.stringify({
                published: ["unknown"],
                merged: ["yes", "pr101"],
              }),
            },
          },
        ],
      });
    },
  );
  assert.equal(result.action, "none");
  assert.equal(result.answer, "已合并？ — 有证据支持 [1]\n已发布？ — 证据不足");
});
test("claim validation rejects missing, extraneous, mistyped and out-of-scope fields", () => {
  const q = parseClaims("/verify merged? | released?")!;
  const valid = { claim1: true, claim2: false, ids: ["pr101"] };
  const sources = [{ id: "pr101" }];
  for (const bad of [
    { ...valid, action: "focus" },
    { ...valid, claim2: "false" },
    { ...valid, ids: ["private"] },
    { ...valid, ids: [] },
    { claim1: true, ids: ["pr101"] },
  ]) {
    assert.throws(() => readClaims(bad, q, sources));
  }
  for (const invalid of [
    "/verify",
    "/verify A||B",
    "/verify ids=x",
    "/verify a=x|a=y",
    "/verify 1|2|3|4|5|6|7",
  ])
    assert.throws(() => parseClaims(invalid));
});
import { checkedAnswer } from "../apps/ask/service.ts";
test("multi-record verification lists states without invoking the model", async () => {
  const q = {
    ...input,
    question: "/verify #101 and #111 both merged?",
    ids: ["pr101", "pr111"],
  };
  const stop = async () => {
    throw Error("should never call provider");
  };
  const result = await checkedAnswer(snapshot, q, cfg, stop, stop);
  assert.deepEqual(result.ids, q.ids);
  assert.match(result.answer, /2 MERGED/);
  const restricted = await checkedAnswer(
    snapshot,
    { ...q, ids: ["pr101"] },
    cfg,
    stop,
    stop,
  );
  assert.deepEqual(restricted.ids, []);
  assert.match(restricted.answer, /Missing/);
});
import { verdicts } from "../apps/ask/claims.ts";
test("distinguish abstention, contradiction, invalid shape and unrelated citations", () => {
  const claim = { a: "#101 merged?" };
  const read = (a: unknown) => verdicts({ a }, claim, snapshot.items);
  assert.equal(read(["unknown"])[0].status, "unknown");
  assert.equal(read(["no", "pr101"])[0].status, "no");
  assert.throws(() => read(false), /format/);
  for (const a of [
    ["yes"],
    ["yes", "pr111"],
    ["unknown", "private"],
    ["yes", "pr101", "pr101"],
  ])
    assert.throws(() => read(a), /citation/);
});

test("invalid verdicts show only packed facts without a retry or a route bypass", async () => {
  const q = { ...input, question: "/verify #101 已合并？" };
  for (const content of ['{"claim1":["yes","pr111"]}', "broken", "{}"]) {
    let calls = 0;
    const send = async () => {
      calls++;
      return Response.json({ choices: [{ message: { content } }] });
    };
    const result = await checkedAnswer(
      snapshot,
      q,
      cfg,
      async () => true,
      send,
    );
    assert.ok("fallback" in result && result.fallback);
    assert.equal(result.action, "none");
    assert.deepEqual(result.ids, ["pr101"]);
    assert.match(result.answer, /MERGED/);
    assert.doesNotMatch(result.answer, /111|broken/);
    await assert.rejects(
      checkedAnswer(
        snapshot,
        { ...q, version: "old" },
        cfg,
        async () => true,
        send,
      ),
      /invalid/,
    );
    assert.equal(calls, 1);
    await assert.rejects(
      checkedAnswer(
        snapshot,
        q,
        { ...cfg, VERIFY_ROUTE: "1" },
        async () => true,
        send,
      ),
      /route mismatch/,
    );
  }
});
