import {
  checkedAnswer as answer,
  type Provider,
  type Question,
} from "./service.ts";
import type { Snapshot } from "../../packages/core/index.ts";
type Env = Provider & { SITE: string; DAILY_LIMIT: string; BUDGET: any };
export class Budget {
  storage: any;
  constructor(ctx: any) {
    this.storage = ctx.storage;
  }
  async fetch(request: Request) {
    const today = new Date().toISOString().slice(0, 10);
    const limit = Number(request.headers.get("limit"));
    const ok = await this.storage.transaction(async (tx: any) => {
      const entry = await tx.get("usage");
      const count = entry?.day === today ? entry.count : 0;
      if (!Number.isSafeInteger(limit) || limit <= count) return false;
      await tx.put("usage", { day: today, count: count + 1 });
      return true;
    });
    return new Response(null, { status: ok ? 204 : 429 });
  }
}
export default {
  async fetch(request: Request, env: Env) {
    if (
      !env.SITE ||
      !env.MODEL_URL?.startsWith("https://") ||
      request.headers.get("origin") !== new URL(env.SITE).origin
    )
      return new Response(null, { status: 403 });
    const headers = {
      "Access-Control-Allow-Origin": new URL(env.SITE).origin,
      "Access-Control-Allow-Methods": "POST",
      "Access-Control-Allow-Headers": "Content-Type",
      "Cache-Control": "no-store",
    };
    if (request.method === "OPTIONS")
      return new Response(null, { status: 204, headers });
    try {
      if (
        request.method !== "POST" ||
        !request.headers.get("content-type")?.startsWith("application/json") ||
        Number(request.headers.get("content-length") ?? Infinity) > 16384
      )
        throw Error();
      const q = (await request.json()) as Question;
      if (q.storyboard !== undefined) throw Error("Studio only");
      const data = await fetch(new URL("data.json", env.SITE), {
        redirect: "error",
        headers: { "Cache-Control": "no-cache" },
      });
      if (!data.ok) throw Error();
      const reserve = async (name: string, n: string) =>
        (
          await env.BUDGET.get(env.BUDGET.idFromName(name)).fetch(
            "https://budget.invalid/",
            { headers: { limit: n } },
          )
        ).ok;
      const result = await answer(
        (await data.json()) as Snapshot,
        q,
        env,
        async () =>
          (await reserve(
            "visitor-" + request.headers.get("CF-Connecting-IP"),
            "10",
          )) && (await reserve("all", env.DAILY_LIMIT)),
        fetch,
        request.signal,
      );
      return Response.json(result, { headers });
    } catch {
      return Response.json({ error: "unavailable" }, { status: 503, headers });
    }
  },
};
