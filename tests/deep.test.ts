import { test } from "node:test";
import assert from "node:assert/strict";
import { discussionEvidence } from "../apps/cli/github.ts";
import { contributions } from "../packages/core/attribution.ts";
import { publish } from "../packages/core/index.ts";
import { demo } from "../apps/cli/demo.ts";
test("review, implementation, discussion and reporting have independent attribution", () => {
  const r = {
    author: { login: "guest" },
    url: "review",
    submittedAt: "2024",
    state: "COMMENTED",
    body: "private",
    commit: { oid: "abc" },
  };
  const evidence = discussionEvidence(
    [r, { ...r, submittedAt: null }],
    [{ ...r, url: "discussion" }],
    [{ comments: { nodes: [{ ...r, path: "src/index.ts", line: 10 }] } }],
  );
  assert.equal(evidence.length, 3);
  assert.ok(!JSON.stringify(evidence).includes("private"));
  const item = {
    ...demo().items[0],
    issues: [{ ...demo().items[0].issues[0], reporter: "guest" }],
    evidence: [
      ...evidence,
      { label: "Commit def", authors: ["dev", "peer"], url: "commit" },
    ],
  };
  const roles = contributions(item);
  assert.equal(roles.filter((e) => e.role === "COMMIT").length, 2);
  assert.ok(!roles.some((e) => e.name === "guest" && e.role === "PR_AUTHOR"));
  assert.ok(roles.some((e) => e.name === "guest" && e.role === "REPORTED"));
  const clean = publish([item], {
    user: "alex",
    excludedAccounts: ["Guest"],
    network: true,
    excludeBots: true,
    withdraw: ["commit"],
    ask: "",
  });
  assert.ok(!JSON.stringify(clean).includes("guest"));
  assert.ok(!contributions(clean[0]).some((e) => e.name === "dev"));
});
