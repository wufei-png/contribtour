import type { Activity } from "../../packages/core/index.ts";
export type Retrieval = {
  EMBED_URL?: string;
  EMBED_MODEL?: string;
  RERANK_URL?: string;
  RERANK_MODEL?: string;
};
async function post(
  base: string,
  path: string,
  body: object,
  send: typeof fetch,
) {
  const endpoint = new URL(base.replace(/\/$/, "") + "/" + path);
  if (
    endpoint.protocol !== "http:" ||
    !["127.0.0.1", "[::1]"].includes(endpoint.hostname)
  )
    throw Error("Only loopback retrieval is permitted");
  const res = await send(endpoint, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(2000),
    redirect: "error",
  });
  if (!res.ok) throw Error("offline");
  return (await res.json()) as any;
}
function unit(v: number[]) {
  if (!Array.isArray(v) || !v.length || !v.every(Number.isFinite))
    throw Error("vector");
  const norm = Math.hypot(...v);
  if (!norm || !Number.isFinite(norm)) throw Error("norm");
  return v.map((n) => n / norm);
}
export async function refine(
  list: Activity[],
  query: string,
  cfg: Retrieval,
  send = fetch,
) {
  if (list.length < 2) return list;
  let rows = list.slice(0, 12);
  const doc = (x: Activity) =>
    x.repo + "#" + x.number + " " + x.title.slice(0, 160);
  if (cfg.EMBED_URL && cfg.EMBED_MODEL)
    try {
      const input = [query, ...rows.map(doc)];
      const { data } = await post(
        cfg.EMBED_URL,
        "embeddings",
        { model: cfg.EMBED_MODEL, input },
        send,
      );
      if (data.length !== input.length) throw Error();
      const [q, ...vs] = data
        .sort((a: any, b: any) => a.index - b.index)
        .map((x: any, i: number) => {
          if (x.index !== i) throw Error();
          return unit(x.embedding);
        }) as number[][];
      const scores = vs.map((v, i) => {
        if (v.length !== q.length) throw Error();
        return v.reduce((s, n, j) => s + n * q[j], 0) + 0.15 / (i + 1);
      });
      rows = rows
        .map((row, i) => ({ row, score: scores[i] }))
        .sort((a, b) => b.score - a.score)
        .map((v) => v.row);
    } catch {
      /* Keep keyword order. */
    }
  if (cfg.RERANK_URL && cfg.RERANK_MODEL)
    try {
      const result = await post(
        cfg.RERANK_URL,
        "rerank",
        {
          query,
          documents: rows.map(doc),
          model: cfg.RERANK_MODEL,
          top_n: rows.length,
        },
        send,
      );
      const ids: number[] = (result.results ?? result.data).map(
        (r: any) => r.index,
      );
      if (
        new Set(ids).size !== ids.length ||
        !ids.every((i) => Number.isInteger(i) && rows[i])
      )
        throw Error();
      rows = [
        ...ids.map((i) => rows[i]),
        ...rows.filter((_, i) => !ids.includes(i)),
      ];
    } catch {
      /* Keep the last valid order. */
    }
  return rows;
}
