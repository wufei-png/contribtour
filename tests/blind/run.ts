import { suite } from "./cases.ts";
import { answer, pack } from "../../apps/ask/service.ts";
import { appendFileSync, existsSync, readFileSync, mkdirSync } from "node:fs";
import { randomBytes } from "node:crypto";
import assert from "node:assert/strict";
const live = process.env.CONFIRM_BLIND === "90";
const dir = ".atlas/blind";
const cfg = {
  MODEL_URL: "http://127.0.0.1:3425/v1",
  MODEL: "codex/gpt-6-luna",
  MODEL_EFFORT: "medium",
  VERIFY_ROUTE: "1",
};
if (!live) {
  console.log(
    "Offline plan only: 30 disjoint dev cases, 30 blind cases x 3 passes.",
  );
  process.exit(0);
}
mkdirSync(dir, { recursive: true });
const catalog = (await (
  await fetch(cfg.MODEL_URL + "/models", { redirect: "error" })
).json()) as any;
assert.ok(
  catalog.data.some(
    (x: any) => x.id === cfg.MODEL && x.reasoning_levels.includes("medium"),
  ),
);
const seedFile = dir + "/seed";
if (!existsSync(seedFile))
  appendFileSync(seedFile, randomBytes(16).toString("hex"), { flag: "wx" });
const seed = readFileSync(seedFile, "utf8");
const cases = suite(seed).filter((c) => c.split === "blind");
const jobs = [1, 2, 3].flatMap((pass) => cases.map((c) => ({ pass, c })));
let fails = 0;
async function worker() {
  while (jobs.length && fails < 3) {
    const { pass, c } = jobs.shift()!;
    const file = dir + "/" + pass + "-" + c.id + ".json";
    if (existsSync(file)) continue;
    const d = {
      user: "sample",
      demo: true,
      version: "v1",
      items: c.items,
      ask: "",
      network: false,
      tours: [],
      partial: [],
      at: "fixture",
    };
    const q = {
      ids: c.items.map((x) => x.id),
      question: c.question,
      version: d.version,
    };
    const retrieved = pack(c.items, c.question).map((s) => s.id);
    let record;
    try {
      const out = await answer(d, q, cfg, async () => true);
      record = { value: out.values?.[0], ids: out.ids };
    } catch (e) {
      if (String(e).includes("route mismatch")) throw e;
      record = { error: true, ids: [] };
      fails++;
    }
    appendFileSync(
      file,
      JSON.stringify({ pass, id: c.id, retrieved, ...record }),
      { flag: "wx" },
    );
    console.log(pass, c.id);
  }
}
await Promise.all([worker(), worker()]);
assert.equal(jobs.length, 0);
