import { suite, models } from "./suite.ts";
import { answer, pack } from "../../apps/ask/service.ts";
import { readFileSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { randomBytes } from "node:crypto";
import assert from "node:assert/strict";
const dir = ".atlas/paired";
if (process.env.CONFIRM_PAIRED !== "180") {
  console.log("Dry run. 30 unseen questions, three passes per model.");
  process.exit();
}
const base = "http://127.0.0.1:3425/v1";
const catalog = (await (
  await fetch(base + "/models", { redirect: "error" })
).json()) as any;
for (const m of models)
  assert.ok(
    catalog.data.some(
      (r: any) => r.id === m && r.reasoning_levels.includes("medium"),
    ),
  );
mkdirSync(dir, { recursive: true });
if (!existsSync(dir + "/seed"))
  writeFileSync(dir + "/seed", randomBytes(24).toString("hex"), { flag: "wx" });
const cases = suite(readFileSync(dir + "/seed", "utf8")).filter(
  (c) => c.split === "blind",
);
const jobs = [1, 2, 3].flatMap((pass) =>
  cases.flatMap((c, i) =>
    models.map((_, j) => ({ c, pass, m: (pass + i + j) % 2 })),
  ),
);
let failures = 0;
async function run() {
  while (jobs.length && failures < 3) {
    const { c, pass, m } = jobs.shift()!;
    const path = dir + "/" + m + "-" + pass + "-" + c.id + ".json";
    if (existsSync(path)) continue;
    writeFileSync(path, "pending", { flag: "wx" });
    const data = {
      user: "example",
      items: c.items,
      network: false,
      version: "paired",
      at: "fixture",
      tours: [],
      partial: [],
      ask: "",
      demo: true,
    };
    const retrieved = pack(c.items, c.question).map((r) => r.id);
    let prediction;
    try {
      const r = await answer(
        data,
        {
          question: c.question,
          ids: c.items.map((x) => x.id),
          version: data.version,
        },
        {
          MODEL_URL: base,
          MODEL: models[m],
          MODEL_EFFORT: "medium",
          VERIFY_ROUTE: "1",
        },
        async () => true,
      );
      prediction = { label: r.checks?.[0].status, ids: r.ids };
    } catch (e) {
      const msg = e instanceof Error ? e.message : "error";
      if (msg === "route mismatch") throw e;
      const error =
        e instanceof SyntaxError
          ? "format"
          : ["citation", "format"].includes(msg)
            ? msg
            : "transport";
      if (error === "transport") failures++;
      prediction = { error, ids: [] };
    }
    writeFileSync(
      path,
      JSON.stringify({ m, pass, id: c.id, retrieved, ...prediction }),
    );
    console.log("remaining", jobs.length);
  }
}
await Promise.all([run(), run()]);
assert.equal(jobs.length, 0);
