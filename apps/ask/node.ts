import { createServer } from "node:http";
import { DatabaseSync } from "node:sqlite";
import { mkdirSync } from "node:fs";
import { createHash } from "node:crypto";
import { pathToFileURL } from "node:url";
import worker from "./worker.ts";
import type { Provider } from "./service.ts";

type Settings = Provider & { SITE: string; DAILY_LIMIT: string };
export function askServer(settings: Settings, db: DatabaseSync) {
  const site = new URL(settings.SITE);
  const model = new URL(settings.MODEL_URL!);
  if (
    site.protocol !== "https:" ||
    model.protocol !== "https:" ||
    !settings.MODEL ||
    ![site, model].every(
      (u) => !u.username && !u.password && !u.hash && !u.search,
    ) ||
    !site.pathname.endsWith("/") ||
    !Number.isSafeInteger(+settings.DAILY_LIMIT) ||
    +settings.DAILY_LIMIT < 1
  )
    throw Error(
      "Configure SITE (HTTPS trailing slash), HTTPS MODEL_URL, MODEL and positive DAILY_LIMIT",
    );
  db.exec(
    "CREATE TABLE IF NOT EXISTS quota(day TEXT,k TEXT,n INTEGER,PRIMARY KEY(day,k))",
  );
  const charge = db.prepare(
    "INSERT INTO quota VALUES(?,?,1) ON CONFLICT(day,k) DO UPDATE SET n=n+1 WHERE n<? RETURNING n",
  );
  const BUDGET = {
    idFromName: (k: string) => k,
    get: (k: string) => ({
      fetch: async (_url: string, req: { headers: { limit: string } }) => {
        const day = new Date().toISOString().slice(0, 10);
        db.prepare("DELETE FROM quota WHERE day<?").run(day);
        const ok = charge.get(
          day,
          createHash("sha256")
            .update(day + k)
            .digest("hex"),
          Number(req.headers.limit),
        );
        return new Response(null, { status: ok ? 204 : 429 });
      },
    }),
  };
  return createServer(async (req, res) => {
    try {
      if (
        req.url !== "/ask" ||
        !["OPTIONS", "POST"].includes(req.method || "")
      ) {
        res.writeHead(404);
        res.end();
        return;
      }
      if (req.headers.origin !== site.origin) {
        res.writeHead(403);
        res.end();
        return;
      }
      const chunks: Buffer[] = [];
      let bytes = 0;
      for await (const chunk of req) {
        bytes += chunk.length;
        if (bytes > 16384) {
          res.writeHead(413);
          res.end();
          return;
        }
        chunks.push(chunk);
      }
      const ctl = new AbortController();
      res.once("close", () => ctl.abort());
      const request = new Request("http://127.0.0.1/ask", {
        method: req.method,
        headers: {
          origin: site.origin,
          "content-type": req.headers["content-type"] || "",
          "content-length": String(bytes),
          "cf-connecting-ip": req.socket.remoteAddress || "local",
        },
        body: req.method === "POST" ? Buffer.concat(chunks) : undefined,
        signal: ctl.signal,
      });
      const result = await worker.fetch(request, { ...settings, BUDGET });
      res.writeHead(result.status, Object.fromEntries(result.headers));
      res.end(Buffer.from(await result.arrayBuffer()));
    } catch {
      res.writeHead(503);
      res.end("{}");
    }
  });
}
if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  const {
    SITE = "",
    DAILY_LIMIT = "",
    MODEL,
    MODEL_KEY,
    MODEL_URL,
    MODEL_PROTOCOL,
    MODEL_EFFORT,
    ASK_PORT = "4288",
  } = process.env;
  mkdirSync(".atlas", { recursive: true });
  askServer(
    {
      SITE,
      DAILY_LIMIT,
      MODEL,
      MODEL_KEY,
      MODEL_URL,
      MODEL_PROTOCOL,
      MODEL_EFFORT,
    },
    new DatabaseSync(".atlas/quota.sqlite"),
  ).listen(Number(ASK_PORT), "127.0.0.1", () =>
    console.log("Ask listening on loopback", ASK_PORT),
  );
}
