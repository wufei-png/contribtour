import { readFileSync } from "node:fs";
import { suite } from "./cases.ts";
const dir = process.argv[2] || ".atlas/blind";
const cases = suite(readFileSync(dir + "/seed", "utf8")).filter(
  (c) => c.split === "blind",
);
for (const pass of [1, 2, 3]) {
  let cited = 0,
    supported = 0,
    complete = 0,
    correct = 0,
    recall = 0,
    positive = 0,
    missed = 0;
  const errors = [];
  for (const c of cases) {
    const r = JSON.parse(
      readFileSync(dir + "/" + pass + "-" + c.id + ".json", "utf8"),
    );
    const ok = r.value === c.gold;
    const full = c.required.every((id) => r.ids.includes(id));
    if (ok) correct++;
    if (full && ok) complete++;
    if (c.gold) {
      positive++;
      if (!r.value) missed++;
    }
    if (!ok || !full) errors.push([c.id, c.gold, r.value, full]);
    cited += r.ids.length;
    if (ok && full)
      supported += r.ids.filter((id: string) => c.required.includes(id)).length;
    if (c.group === "compare")
      recall += c.required.filter((id) => r.retrieved.includes(id)).length;
  }
  console.log(
    JSON.stringify({
      pass,
      correct,
      complete,
      supported,
      cited,
      recallOf10: recall,
      missed,
      positive,
      errors,
    }),
  );
}
