import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { createHash } from "node:crypto";
import { demo } from "../apps/cli/demo.ts";
import { backup, restore, emergency } from "../apps/cli/recovery.ts";
test("recovery preserves content without restoring old permissions in place", () => {
  const base = mkdtempSync(tmpdir() + "/tour-"),
    path = base + "/backup";
  backup(".", path);
  restore(path, base + "/review");
  assert.equal(
    readFileSync(base + "/review/tours.json", "utf8"),
    readFileSync("content/tours.json", "utf8"),
  );
  assert.throws(() => restore(path, base + "/review"));
  const data = JSON.parse(readFileSync(path, "utf8"));
  writeFileSync(path, JSON.stringify({ ...data, payload: "[]" }));
  assert.throws(() => restore(path, base + "/bad"), /checksum/);
});
test("offline withdrawal keeps original timestamp and disables derived surfaces", () => {
  const body = {
    ...demo(),
    demo: true,
    network: true,
    ask: "https://example.org",
  };
  const old = {
    ...body,
    version: createHash("sha256").update(JSON.stringify(body)).digest("hex"),
    at: "old",
  };
  const cfg = {
    user: "demo",
    network: true,
    excludedAccounts: [],
    excludeBots: true,
    withdraw: ["pr101"],
    ask: "",
  };
  const next = emergency(old, cfg);
  assert.equal(next.at, "old");
  assert.equal(next.ask, "");
  assert.equal(next.network, false);
  assert.equal(next.tours.length, 0);
  assert.ok(!next.items.some((i) => i.id === "pr101"));
  assert.throws(() => emergency({ ...old, version: "stale" }, cfg));
});
