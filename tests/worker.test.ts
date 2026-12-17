import { test } from "node:test";
import assert from "node:assert/strict";
import worker from "../apps/ask/worker.ts";
import { demo } from "../apps/cli/demo.ts";
test("public Ask verifies origin, snapshot, budget and cited output end to end with fake upstream", async () => {
  const env = {
    SITE: "https://site.invalid/",
    MODEL_URL: "https://provider.invalid/v1",
    MODEL: "fixture",
    DAILY_LIMIT: "1",
    BUDGET: {
      idFromName: (s: string) => s,
      get: (id: string) => ({
        fetch: async () =>
          new Response(null, {
            status: id === "all" && used++ > 0 ? 429 : 204,
          }),
      }),
    },
  };
  let used = 0,
    calls = 0;
  const orig = globalThis.fetch;
  globalThis.fetch = async (url) => {
    if (String(url) === env.SITE + "data.json")
      return Response.json({ ...demo(), version: "latest" });
    assert.equal(url, env.MODEL_URL + "/chat/completions");
    calls++;
    return Response.json({
      choices: [
        {
          message: {
            content: JSON.stringify({
              answer: "Fact",
              action: "none",
              ids: ["pr101"],
            }),
          },
        },
      ],
    });
  };
  const ask = (version = "latest", origin = "https://site.invalid") => {
    const body = JSON.stringify({ question: "Why?", ids: ["pr101"], version });
    return worker.fetch(
      new Request("https://ask.invalid", {
        method: "POST",
        headers: {
          origin,
          "content-length": String(body.length),
          "content-type": "application/json",
        },
        body,
      }),
      env,
    );
  };
  try {
    assert.equal((await ask("latest", "https://other.invalid")).status, 403);
    assert.equal((await ask("old")).status, 503);
    assert.equal((await ask()).status, 200);
    assert.equal((await ask()).status, 503);
    assert.equal(calls, 1);
  } finally {
    globalThis.fetch = orig;
  }
});
