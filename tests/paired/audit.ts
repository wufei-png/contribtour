// Post-run integrity check only. Does not change the frozen scorer.
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { suite, models, groups } from "./suite.ts";
import { pack } from "../../apps/ask/service.ts";
type Row = {
  pass: number;
  m: number;
  id: string;
  ids: string[];
  retrieved: string[];
  label?: string;
  error?: string;
};
const input: { seed: string; rows: Row[] } = JSON.parse(
  readFileSync(process.argv[2], "utf8"),
);
const blind = suite(input.seed).filter((c) => c.split === "blind");
assert.equal(input.rows.length, 180);
assert.equal(
  new Set(input.rows.map((r) => [r.m, r.pass, r.id].join("/"))).size,
  180,
);
for (const c of blind) {
  const candidates = pack(c.items, c.question);
  const evidence = candidates.filter((x) => c.required.includes(x.id));
  assert.equal(evidence.length, c.required.length);
  const a = evidence[0];
  const yesNo = (condition: boolean) => (condition ? "yes" : "no");
  let observed;
  switch (c.group) {
    case "count":
    case "compare":
      observed =
        evidence.length !== 2
          ? "unknown"
          : yesNo(evidence.every((x) => x.state === "MERGED"));
      break;
    case "role": {
      const author = a.roles.find((r) => r[1] === "AUTHOR");
      observed = author ? yesNo(c.question.includes(author[0])) : "unknown";
      break;
    }
    case "version": {
      const e = a.evidence.find((row) => row[0].startsWith("Current HEAD"));
      observed = e ? yesNo(e[0].endsWith("SUCCESS")) : "unknown";
      break;
    }
    case "proof":
      observed = !a.evidence.length
        ? "unknown"
        : yesNo(
            a.evidence.some((row) => row[0].startsWith("Signed deployment")),
          );
      break;
    case "scope":
      observed = a.issues.length ? yesNo(a.issues[0][2] === true) : "unknown";
      break;
  }
  assert.equal(observed, c.label, c.id);
  const rows = input.rows.filter((r) => r.id === c.id);
  assert.equal(rows.length, 6);
  for (const row of rows) {
    assert.ok(models[row.m] && [1, 2, 3].includes(row.pass));
    assert.deepEqual(
      row.retrieved,
      candidates.map((x) => x.id),
    );
    assert.ok(row.ids.every((id) => row.retrieved.includes(id)));
  }
}
for (const [m, model] of models.entries()) {
  const byGroup = groups.map((group) => {
    let correct = 0,
      errors = 0,
      unstable = 0;
    for (const c of blind.filter((c) => c.group === group)) {
      const trials = input.rows.filter((r) => r.id === c.id && r.m === m);
      correct += trials.filter((r) => r.label === c.label).length;
      errors += trials.filter((r) => r.error).length;
      if (new Set(trials.map((r) => r.label || r.error)).size > 1) unstable++;
    }
    return { group, correct, errors, unstable };
  });
  console.log(model, JSON.stringify(byGroup));
}
