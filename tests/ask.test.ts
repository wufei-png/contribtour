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
