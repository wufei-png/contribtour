import { test } from "node:test";
import assert from "node:assert/strict";
import { checkedAnswer } from "../apps/ask/service.ts";
import { demo } from "../apps/cli/demo.ts";
const d = {
  ...demo(),
  demo: true,
  network: false,
  at: "now",
  version: "1",
  ask: "",
  partial: [],
};
const input = {
  agent: true,
  version: "1",
  ids: ["pr101"],
  question: "Who did this?",
};
const cfg = { MODEL_URL: "https://model.invalid", MODEL: "test" };
function response(content: string) {
  return Response.json({ choices: [{ message: { content } }] });
}
test("two separately charged calls use a closed plan and the selected evidence", async () => {
  let n = 0;
  const result = await checkedAnswer(
    d,
    input,
    cfg,
    async () => ++n <= 2,
    async (_, o) => {
      const user = JSON.parse(JSON.parse(String(o?.body)).messages[1].content);
      assert.deepEqual(
        user.index.map((x: any) => x.id),
        ["pr101"],
      );
      if (!user.observations) return response('["roles","checks"]');
      assert.equal(user.observations[0][0], "roles");
      return response('{"ids":["pr101"],"answer":"alex","action":"focus"}');
    },
  );
  assert.equal(n, 2);
  assert.equal(result.action, "none");
  assert.deepEqual(result.ids, ["pr101"]);
});
test("invalid plans, stale scopes, cancellations and exhausted budgets stop before synthesis", async () => {
  let sent = 0;
  const ask = async (plan: string, abort?: AbortController) =>
    checkedAnswer(
      d,
      input,
      cfg,
      async () => true,
      async () => {
        sent++;
        abort?.abort();
        return response(plan);
      },
      abort?.signal,
    );
  const fallback = await ask('["shell"]');
  assert.ok("fallback" in fallback && fallback.fallback);
  await assert.rejects(ask('["counts"]', new AbortController()));
  assert.equal(sent, 2);
  await assert.rejects(
    checkedAnswer(d, { ...input, version: "old" }, cfg, async () => true),
    /invalid/,
  );
  let limit = 1;
  await assert.rejects(
    checkedAnswer(
      d,
      input,
      cfg,
      async () => limit-- > 0,
      async () => response('["roles"]'),
    ),
    /limit/,
  );
});
