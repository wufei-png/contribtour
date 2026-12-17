import { execFile } from "node:child_process";
import { promisify } from "node:util";
import type { Snapshot } from "../../packages/core/index.ts";
const run = promisify(execFile);
async function get(path: string) {
  const { stdout } = await run(
    "gh",
    ["api", "--hostname", "github.com", path],
    { timeout: 12000, maxBuffer: 8_000_000 },
  );
  return JSON.parse(stdout);
}
// The client supplies an existing anchor, never a URL to fetch. No body is cached.
export async function readPatch(
  snapshot: Snapshot,
  input: { version: string; id: string; source: string },
  request = get,
) {
  const row = snapshot.items.find((r) => r.id === input.id);
  const ev = row?.evidence.find(
    (e) => e.url === input.source && e.type === "change",
  );
  if (
    snapshot.demo ||
    input.version !== snapshot.version ||
    !row ||
    row.kind !== "pr" ||
    !ev?.path ||
    !ev.sha ||
    ev.sha !== row.head ||
    !/^[-\w.]+\/[-\w.]+$/.test(row.repo) ||
    row.repo.split("/").some((p) => p === "." || p === "..") ||
    !Number.isSafeInteger(row.number)
  )
    throw Error("Invalid anchor");
  const path = "repos/" + row.repo + "/pulls/" + row.number;
  const verify = async () => {
    const pr = await request(path);
    if (
      pr.node_id !== row.id ||
      pr.base?.repo?.visibility !== "public" ||
      pr.base.repo.full_name !== row.repo ||
      pr.head?.sha !== ev.sha
    )
      throw Error("Refresh this record");
    return pr.base.sha;
  };
  const base = await verify();
  const files = await request(path + "/files?per_page=100");
  const file = files.find((f: { filename: string }) => f.filename === ev.path);
  if (
    !base ||
    !file?.patch ||
    file.additions !== ev.additions ||
    file.deletions !== ev.deletions ||
    base !== (await verify())
  )
    throw Error("No matching patch");
  return {
    path: ev.path,
    head: ev.sha,
    base,
    patch: file.patch.slice(0, 6000),
    limited: file.patch.length > 6000,
  };
}
