// Personal opt-in entry point. No credentials, automatic provider or public listener.
import { execFileSync } from "node:child_process";
const version = JSON.parse(
  execFileSync("magpie", ["status", "--json"], { encoding: "utf8" }),
);
const origin = new URL(version.url);
if (
  !version.running ||
  origin.protocol !== "http:" ||
  origin.hostname !== "127.0.0.1" ||
  !origin.port
)
  throw Error("Start a loopback Magpie gateway first.");
const model = process.argv.includes("--terra")
  ? "codex/gpt-6.1-terra"
  : "codex/gpt-6-luna";
const url = origin.origin + "/v1";
const catalog = (await (
  await fetch(url + "/models", {
    redirect: "error",
    signal: AbortSignal.timeout(4000),
  })
).json()) as { data: { id: string; reasoning_levels?: string[] }[] };
if (
  !catalog.data.some(
    (x) => x.id === model && x.reasoning_levels?.includes("medium"),
  )
)
  throw Error("The requested model and effort are not available.");
delete process.env.MODEL_KEY;
Object.assign(process.env, {
  MODEL_URL: url,
  MODEL_PROTOCOL: "chat",
  MODEL: model,
  MODEL_EFFORT: "medium",
  VERIFY_ROUTE: "1",
});
console.log(
  "Local AI enabled ·",
  model,
  "· medium · questions send selected public records to the gateway",
);
await import("./server.ts");
