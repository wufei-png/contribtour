import { readFileSync } from "node:fs";
import { suite, models, labels } from "./suite.ts";
import assert from "node:assert/strict";
const report = JSON.parse(readFileSync(process.argv[2], "utf8"));
const cases = suite(report.seed).filter((c) => c.split === "blind");
assert.equal(report.rows.length, 180);
for (const [m, model] of models.entries())
  for (const pass of [1, 2, 3]) {
    let good = 0,
      complete = 0,
      needed = 0,
      hits = 0,
      cited = 0,
      recall = 0,
      targets = 0,
      miss = 0,
      wrong = 0;
    const errors: string[] = [];
    for (const c of cases) {
      const rows = report.rows.filter(
        (x: any) => x.m === m && x.pass === pass && x.id === c.id,
      );
      assert.equal(rows.length, 1);
      const r = rows[0],
        ok = r.label === c.label,
        full = c.required.every((k) => r.ids.includes(k));
      assert.ok(r.error || labels.includes(r.label));
      if (ok) good++;
      if (c.label !== "unknown") {
        needed++;
        if (ok && full) complete++;
        if (!r.label || r.label === "unknown") miss++;
      }
      if (!ok && r.label && r.label !== "unknown") wrong++;
      cited += r.ids.length;
      if (ok)
        hits += r.ids.filter((id: string) => c.required.includes(id)).length;
      if (c.group === "compare") {
        targets += c.required.length;
        recall += c.required.filter((id) => r.retrieved.includes(id)).length;
      }
      if (!ok || (!full && c.label !== "unknown"))
        errors.push(c.id + ":" + (r.error || r.label));
    }
    console.log(
      JSON.stringify({
        model,
        pass,
        good,
        complete,
        needed,
        hits,
        cited,
        recall,
        targets,
        miss,
        wrong,
        errors,
      }),
    );
  }
