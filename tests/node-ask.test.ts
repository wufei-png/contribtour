import { test } from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { once } from "node:events";
import { demo } from "../apps/cli/demo.ts";
import { askServer } from "../apps/ask/node.ts";
test("self-hosted Ask enforces same-site origin, atomic quota and Responses protocol", async () => {
  const db = new DatabaseSync(":memory:");
  const settings = {
    SITE: "https://site.invalid/",
    MODEL: "test",
    MODEL_URL: "https://model.invalid/v1",
    MODEL_PROTOCOL: "responses",
    DAILY_LIMIT: "1",
  };
  const server = askServer(settings, db);
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const port = (server.address() as { port: number }).port;
  const http = globalThis.fetch;
  let calls = 0;
  globalThis.fetch = async (url, init) => {
    if (String(url) === settings.SITE + "data.json")
      return Response.json({ ...demo(), version: "v" });
    assert.equal(url, settings.MODEL_URL + "/responses");
    const sent = JSON.parse(String(init?.body));
    assert.equal(sent.store, false);
    assert.equal(sent.input[0].role, "system");
    calls++;
    return Response.json({
      status: "completed",
      output: [
        { type: "reasoning" },
        {
          type: "message",
          content: [
            {
              type: "output_text",
              text: JSON.stringify({
                answer: "ok",
                ids: ["pr101"],
                action: "none",
              }),
            },
          ],
        },
      ],
    });
  };
  const send = (origin = "https://site.invalid") =>
    http("http://127.0.0.1:" + port + "/ask", {
      method: "POST",
      headers: { origin, "content-type": "application/json" },
      body: JSON.stringify({
        ids: ["pr101"],
        version: "v",
        question: "Explain",
      }),
    });
  try {
    assert.equal((await send("https://other.invalid")).status, 403);
    assert.deepEqual(
      (await Promise.all([send(), send()])).map((x) => x.status).sort(),
      [200, 503],
    );
    assert.equal(calls, 1);
  } finally {
    globalThis.fetch = http;
    server.close();
    db.close();
  }
});
