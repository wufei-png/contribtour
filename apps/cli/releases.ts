import { execFileSync } from "node:child_process";
import { key, type Activity } from "../../packages/core/index.ts";
const read = (path: string) =>
  JSON.parse(
    execFileSync("gh", ["api", path], {
      encoding: "utf8",
      timeout: 30000,
      maxBuffer: 16000000,
    }),
  );
// Recompute every time: tags are mutable and releases can be withdrawn.
export function verifyRelease(item: Activity, tag: string, api = read) {
  if (item.kind !== "pr" || item.state !== "MERGED") return;
  const root = "repos/" + item.repo;
  const pr = api(root + "/pulls/" + item.number);
  if (
    !pr.merged ||
    pr.base.repo.visibility !== "public" ||
    pr.node_id !== item.id ||
    !pr.merge_commit_sha
  )
    return;
  const release = api(root + "/releases/tags/" + encodeURIComponent(tag));
  if (!release.published_at || release.draft || release.tag_name !== tag)
    return;
  const sha = api(root + "/commits/" + encodeURIComponent(tag)).sha;
  if (!/^[a-f0-9]{40}$/.test(sha)) throw Error("Invalid target");
  const status = api(
    root + "/compare/" + pr.merge_commit_sha + "..." + sha,
  ).status;
  if (!["ahead", "identical"].includes(status)) return;
  return {
    url: release.html_url,
    sha,
    label:
      "Release ancestry · " +
      tag +
      " · " +
      sha.slice(0, 8) +
      " includes " +
      pr.merge_commit_sha.slice(0, 8),
  };
}
export function addReleases(
  items: Activity[],
  tags: Record<string, string>,
  notes: string[],
) {
  for (const item of items) {
    const tag = tags[key(item)];
    if (!tag || item.kind !== "pr") continue;
    try {
      const evidence = verifyRelease(item, tag);
      if (evidence) {
        item.evidence.push(evidence);
        continue;
      }
    } catch {}
    notes.push(key(item) + " release ancestry unverified");
  }
}
