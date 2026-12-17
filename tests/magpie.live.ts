// Deliberately excluded from npm test and CI: this sends two synthetic questions.
import { strict as assert } from "node:assert";
import { demo } from "../apps/cli/demo.ts";
import { answer } from "../apps/ask/service.ts";
const model = "codex/gpt-6-luna";
const origin = process.env.MAGPIE_URL || "http://127.0.0.1:3425/v1";
if (
  process.env.CONFIRM_LIVE !== "yes" ||
  new URL(origin).hostname !== "127.0.0.1"
)
  throw Error("Set CONFIRM_LIVE=yes to opt in to two local gateway requests.");
const cfg = {
  MODEL: model,
  MODEL_URL: origin,
  MODEL_EFFORT: "medium",
  VERIFY_ROUTE: "1",
};
const d = {
  ...demo(),
  demo: true,
  at: "fixture",
  network: true,
  ask: "",
  version: "fixture",
};
const catalog = (await (
  await fetch(origin + "/models", { redirect: "error" })
).json()) as any;
assert.ok(
  catalog.data.some(
    (x: any) => x.id === model && x.reasoning_levels?.includes("medium"),
  ),
);
const question =
  "Compare both records. Which one closed its linked issue and which one did not? Give both PR numbers.";
const ids = ["pr101", "pr121"];
const first = await answer(
  d,
  { question, ids, version: d.version },
  cfg,
  async () => true,
);
assert.deepEqual(new Set(first.ids), new Set(ids));
assert.match(first.answer, /101/);
assert.match(first.answer, /121/);
console.log(model, "medium", first);
const follow = await answer(
  d,
  {
    question:
      "这条已合并的 PR 能证明已经发布到生产环境吗？用中文回答并聚焦记录。",
    previous: question,
    ids: ["pr121"],
    version: d.version,
  },
  cfg,
  async () => true,
);
assert.deepEqual(follow.ids, ["pr121"]);
assert.match(follow.answer, /无法|未|没有|不足|不能|不代表|不等于|缺少/);
console.log(model, "medium", follow);
