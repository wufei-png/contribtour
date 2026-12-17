import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { answer } from "../ask/service.ts";
const port = Number(process.env.STUDIO_PORT || 4218);
const host = "127.0.0.1:" + port;
const root = "apps/site/dist/";
const snapshot = process.env.ATLAS_SNAPSHOT || root + "data.json";
const mime: Record<string, string> = {
  html: "text/html",
  js: "text/javascript",
  css: "text/css",
  json: "application/json",
};
createServer(async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  try {
    if (req.headers.host !== host) throw Error();
    const url = new URL(req.url!, "http://" + host).pathname;
    if (
      req.method === "POST" &&
      url === "/ask" &&
      req.headers.origin === "http://" + host &&
      Number(req.headers["content-length"] ?? Infinity) < 16384
    ) {
      let body = "";
      for await (const c of req) body += c;
      const result = await answer(
        JSON.parse(await readFile(snapshot, "utf8")),
        JSON.parse(body),
        {
          MODEL_URL: process.env.MODEL_URL,
          MODEL: process.env.MODEL,
          MODEL_KEY: process.env.MODEL_KEY,
        },
        async () => true,
      );
      res.setHeader("Content-Type", "application/json");
      res.end(JSON.stringify(result));
      return;
    }
    if (
      req.method !== "GET" ||
      !/^\/[a-zA-Z0-9_./-]*$/.test(url) ||
      url.includes("..")
    )
      throw Error();
    const preview = url.startsWith("/preview/") || url === "/data.json";
    const file = url.replace(/^\/preview\//, "/").replace(/\/$/, "/index.html");
    const bytes = await readFile(
      file === "/data.json"
        ? snapshot
        : (preview ? root : "apps/studio/dist/") + file,
    );
    res.setHeader(
      "Content-Type",
      mime[file.split(".").pop()!] || "application/octet-stream",
    );
    res.end(bytes);
  } catch {
    res.writeHead(404);
    res.end("{}");
  }
}).listen(port, "127.0.0.1", () => console.log("Studio http://" + host));
