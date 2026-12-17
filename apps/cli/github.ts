import { DatabaseSync } from "node:sqlite";
import { mkdirSync } from "node:fs";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { isDirect, topic, type Activity } from "../../packages/core/index.ts";
function request(query: string, variables: Record<string, unknown>): any {
  const result = JSON.parse(
    execFileSync("gh", ["api", "graphql", "--input", "-"], {
      input: JSON.stringify({ query, variables }),
      encoding: "utf8",
      timeout: 60000,
      maxBuffer: 16000000,
    }),
  );
  if (result.errors) throw Error("GitHub returned incomplete data");
  return result.data;
}
function api(query: string, variables: Record<string, unknown>) {
  for (let i = 0; ; i++) {
    try {
      return request(query, variables);
    } catch (error) {
      if (i === 2) throw error;
      Atomics.wait(
        new Int32Array(new SharedArrayBuffer(4)),
        0,
        0,
        2 ** i * 1200,
      );
    }
  }
}
export function search(
  q: string,
  lo = 0,
  hi = Math.floor(Date.now() / 1000),
  run = api,
): string[] {
  const iso = (v: number) =>
    new Date(v * 1000).toISOString().replace(".000Z", "Z");
  let next = null,
    count = -1;
  const ids: string[] = [];
  do {
    const page: any = run(
      "query($q:String!,$cursor:String){search(type:ISSUE,query:$q,first:100,after:$cursor){issueCount pageInfo{hasNextPage endCursor} nodes{...on Issue{id} ...on PullRequest{id}}}}",
      { q: q + " created:" + iso(lo) + ".." + iso(hi), cursor: next },
    ).search;
    if (page.issueCount > 990) {
      if (lo >= hi) throw Error("Unsplittable search window");
      const mid = Math.floor((lo + hi) / 2);
      return [
        ...new Set([
          ...search(q, lo, mid, run),
          ...search(q, mid + 1, hi, run),
        ]),
      ];
    }
    if (count >= 0 && page.issueCount !== count)
      throw Error("Search changed during pagination");
    count = page.issueCount;
    ids.push(...page.nodes.map((n: any) => n.id));
    next = page.pageInfo.hasNextPage ? page.pageInfo.endCursor : null;
  } while (next);
  if (
    new Set(ids).size !== count ||
    ids.length !== count ||
    ids.some((i) => !i)
  )
    throw Error("Incomplete search");
  return ids;
}
const common =
  "id number updatedAt state title url createdAt author{login __typename} repository{visibility nameWithOwner} timelineItems(first:50,itemTypes:[CLOSED_EVENT,REOPENED_EVENT]){pageInfo{hasNextPage} nodes{__typename ...on ClosedEvent{createdAt} ...on ReopenedEvent{createdAt}}} comments(last:8){pageInfo{hasPreviousPage} nodes{url createdAt author{login __typename}}}";
const details =
  "query($ids:[ID!]!){nodes(ids:$ids){... on Issue{" +
  common +
  "} ... on PullRequest{" +
  common +
  `
 headRefOid mergedAt
 mergedBy{login __typename}
 commitsHead:commits(last:1){nodes{commit{statusCheckRollup{state}}}}
 closingIssuesReferences(first:25){pageInfo{hasNextPage} nodes{
 id number state title url repository{visibility nameWithOwner} author{login}
 timelineItems(last:1,itemTypes:[CLOSED_EVENT]){nodes{...on ClosedEvent{closer{...on PullRequest{id}}}}}
 }}
 reviews(first:60){pageInfo{hasNextPage} nodes{id state submittedAt url commit{oid} author{login __typename}}}
 reviewThreads(first:15){pageInfo{hasNextPage} nodes{comments(first:1){nodes{url createdAt path line originalLine commit{oid} author{login __typename}}}}}
 commits(first:40){pageInfo{hasNextPage} nodes{commit{oid url committedDate authors(first:5){nodes{user{login}} pageInfo{hasNextPage}}}}}
 files(first:50){pageInfo{hasNextPage} nodes{path changeType additions deletions}}
}}}`;
// Recheck permissions, closure events and CI even on cache hits.
const overview = details.slice(0, details.indexOf(" reviews(first:")) + "}}}";
export function refresh(ids: string[], db: DatabaseSync, run = api) {
  db.exec(
    "CREATE TABLE IF NOT EXISTS checkpoint(id TEXT PRIMARY KEY,stamp TEXT,body TEXT,at INTEGER)",
  );
  const read = db.prepare("SELECT body,stamp,at FROM checkpoint WHERE id=?");
  const put = db.prepare("INSERT OR REPLACE INTO checkpoint VALUES(?,?,?,?)");
  const live = new Map<string, any>(),
    miss: string[] = [];
  const stamp = (n: any) =>
    JSON.stringify([2, n.repository.nameWithOwner, n.updatedAt, n.headRefOid]);
  for (let i = 0; i < ids.length; i += 40) {
    const batch = ids.slice(i, i + 40);
    const { nodes } = run(overview, { ids: batch });
    for (const [j, id] of batch.entries()) {
      const n = nodes[j];
      if (!n || n.id !== id || n.repository.visibility !== "PUBLIC")
        throw Error("Missing or restricted record");
      live.set(id, n);
      if (!n.headRefOid) continue;
      const prior = read.get(id);
      if (
        prior &&
        prior.stamp === stamp(n) &&
        Date.now() - Number(prior.at) < 86400000 &&
        process.env.ATLAS_FULL !== "1"
      )
        Object.assign(n, JSON.parse(String(prior.body)));
      else miss.push(id);
    }
  }
  for (let i = 0; i < miss.length; i += 10) {
    const batch = miss.slice(i, i + 10);
    const { nodes } = run(details, { ids: batch });
    for (const [j, id] of batch.entries()) {
      const n = nodes[j];
      if (
        !n ||
        n.id !== id ||
        n.repository.visibility !== "PUBLIC" ||
        stamp(n) !== stamp(live.get(id))
      )
        throw Error("Record changed during collection");
      const { reviews, commits, files, reviewThreads } = n;
      put.run(
        id,
        stamp(n),
        JSON.stringify({ reviews, commits, files, reviewThreads }),
        Date.now(),
      );
      live.set(id, n);
    }
  }
  for (const r of db.prepare("SELECT id FROM checkpoint").all())
    if (!live.has(String(r.id)))
      db.prepare("DELETE FROM checkpoint WHERE id=?").run(r.id);
  console.log("Detail refresh", miss.length, "of", ids.length);
  return ids.map((id) => live.get(id));
}
export function collect(user: string) {
  if (!/^[a-z0-9-]{1,39}$/i.test(user)) throw Error("Invalid GitHub login");
  const account = api("query($u:String!){user(login:$u){login}}", { u: user })
    .user.login;
  const scope = " is:public -user:" + account;
  const prs = search("is:pr author:" + account + scope),
    issues = search("is:issue author:" + account + scope);
  const reviews = new Set(search("is:pr reviewed-by:" + account + scope));
  const ids = [...new Set([...prs, ...issues, ...reviews])],
    rows: Activity[] = [],
    partial: string[] = [];
  mkdirSync(".atlas", { recursive: true });
  const checkpoint = new DatabaseSync(
    ".atlas/" + account + ".checkpoint.sqlite",
  );
  let fresh;
  try {
    fresh = refresh(ids, checkpoint);
  } finally {
    checkpoint.close();
  }
  for (let start = 0; start < ids.length; start += 10) {
    const batch = ids.slice(start, start + 10),
      nodes = fresh.slice(start, start + 10);
    if (nodes.length !== batch.length) throw Error("Missing objects");
    for (const [j, n] of nodes.entries()) {
      if (
        !n ||
        n.id !== batch[j] ||
        n.repository.visibility !== "PUBLIC" ||
        n.repository.nameWithOwner.split("/")[0].toLowerCase() ===
          account.toLowerCase()
      )
        throw Error("Visibility changed");
      const repo = n.repository.nameWithOwner,
        label = repo + "#" + n.number;
      const bounded = (obj: any, kind: string) => {
        if (obj?.pageInfo?.hasNextPage) partial.push(label + " " + kind);
        return obj?.nodes || [];
      };
      let rr = n.reviews?.nodes || [];
      if (n.reviews?.pageInfo.hasNextPage && !reviews.has(n.id))
        partial.push(label + " reviews");
      if (reviews.has(n.id) && n.reviews.pageInfo.hasNextPage) {
        let cursor = null;
        rr = [];
        do {
          const page: any = api(
            "query($id:ID!,$c:String){node(id:$id){...on PullRequest{reviews(first:100,after:$c){nodes{id state submittedAt url commit{oid} author{login __typename}}pageInfo{hasNextPage endCursor}}}}}",
            { id: n.id, c: cursor },
          ).node.reviews;
          rr.push(...page.nodes);
          cursor = page.pageInfo.hasNextPage ? page.pageInfo.endCursor : null;
        } while (cursor);
      }
      const actors: Activity["actors"] = [],
        evidence: Activity["evidence"] = [];
      const add = (x: any, role: string) => {
        if (
          x?.login &&
          !actors.some((a) => a.name === x.login && a.role === role)
        )
          actors.push({
            name: x.login,
            role,
            bot: x.__typename === "Bot" || x.login.endsWith("[bot]"),
          });
      };
      add(n.author, "AUTHOR");
      add(n.mergedBy, "MERGED");
      for (const r of rr) if (r.submittedAt) add(r.author, r.state);
      if (n.comments?.pageInfo.hasPreviousPage)
        partial.push(label + " earlier comments");
      const threads = bounded(n.reviewThreads, "review threads");
      const events = bounded(n.timelineItems, "state events")
        .filter((x: any) => x?.createdAt)
        .map((x: any) => ({
          at: x.createdAt,
          state: x.__typename === "ClosedEvent" ? "CLOSED" : "OPEN",
        }));
      if (n.mergedAt) events.push({ at: n.mergedAt, state: "MERGED" });
      const context = discussionEvidence(rr, n.comments?.nodes || [], threads);
      for (const e of context)
        for (const name of e.authors || [])
          if (e.type !== "review")
            add(
              { login: name },
              e.type === "line" ? "CODE_COMMENT" : "DISCUSSION",
            );
      if (n.headRefOid) {
        const head = n.headRefOid;
        const checks = n.commitsHead?.nodes[0]?.commit.statusCheckRollup;
        if (checks)
          evidence.push({
            label:
              "GitHub check rollup · " +
              head.slice(0, 8) +
              " · " +
              checks.state,
            url: n.url + "/checks",
            sha: head,
            check: checks.state,
            type: "check",
          });
        if (n.mergedAt)
          evidence.push({
            label: "Merged " + n.mergedAt,
            url: n.url,
            at: n.mergedAt,
            type: "merge",
          });
      }
      for (const { commit: c } of bounded(n.commits, "commits")) {
        const names = bounded(c.authors, "coauthors")
          .map((a: any) => a.user?.login)
          .filter(Boolean);
        names.forEach((login: string) => add({ login }, "COMMIT"));
        evidence.push({
          label: "Commit " + c.oid.slice(0, 8),
          url: c.url,
          authors: names,
          sha: c.oid,
          at: c.committedDate,
          type: "commit",
        });
      }
      for (const f of bounded(n.files, "files"))
        evidence.push({
          label: "Diff · " + f.path,
          type: "change",
          path: f.path,
          sha: n.headRefOid,
          additions: f.additions,
          deletions: f.deletions,
          changeType: f.changeType,
          url:
            n.url +
            "/files#diff-" +
            createHash("sha256").update(f.path).digest("hex"),
        });
      evidence.push(...context);
      const base: Activity = {
        repo,
        createdAt: n.createdAt,
        head: n.headRefOid,
        transitions: events,
        incompleteHistory: n.timelineItems?.pageInfo.hasNextPage || undefined,
        id: n.id,
        number: n.number,
        title: n.title,
        topic: topic(n.title),
        state: n.state,
        date: n.createdAt.slice(0, 10),
        url: n.url,
        kind: n.commits ? "pr" : "issue",
        actors,
        evidence,
        issues: bounded(n.closingIssuesReferences, "references")
          .filter((x: any) => x?.repository.visibility === "PUBLIC")
          .map((x: any) => ({
            name: x.repository.nameWithOwner + "#" + x.number,
            title: x.title,
            url: x.url,
            direct: isDirect(x, n),
            other:
              !!x.author &&
              x.author.login.toLowerCase() !== account.toLowerCase(),
            reporter: x.author?.login,
            state: x.state,
          })),
      };
      if (n.author?.login === account) rows.push(base);
      else if (!reviews.has(n.id)) throw Error("Author mismatch");
      if (reviews.has(n.id))
        for (const r of rr)
          if (r.author?.login === account && r.submittedAt)
            rows.push({
              ...base,
              kind: "review",
              id: r.id,
              createdAt: r.submittedAt,
              transitions: [],
              url: r.url,
              date: r.submittedAt.slice(0, 10),
              state: r.state,
              issues: [],
            });
    }
  }
  return {
    user: account,
    items: [...new Map(rows.map((x) => [x.id, x])).values()].sort((a, b) =>
      b.date.localeCompare(a.date),
    ),
    partial: [...new Set(partial)],
  };
}

// Store public anchors and role metadata only. Never copy comment bodies into a site.
export function discussionEvidence(
  reviews: any[],
  comments: any[],
  threads: any[],
): Activity["evidence"] {
  const rows: Activity["evidence"] = [];
  const names = (a: any) => (a?.login ? [a.login] : []);
  for (const r of reviews)
    if (r.submittedAt && r.url)
      rows.push({
        type: "review",
        label: "Review · " + r.state,
        url: r.url,
        at: r.submittedAt,
        authors: names(r.author),
        sha: r.commit?.oid,
      });
  for (const r of comments)
    if (r?.url)
      rows.push({
        type: "discussion",
        label: "Discussion",
        url: r.url,
        at: r.createdAt,
        authors: names(r.author),
      });
  for (const thread of threads) {
    const r = thread?.comments?.nodes?.[0];
    if (!r?.url) continue;
    const line = r.line ?? r.originalLine;
    rows.push({
      type: "line",
      label: "Review comment · " + r.path + (line ? ":" + line : ""),
      url: r.url,
      at: r.createdAt,
      authors: names(r.author),
      path: r.path,
      line,
      sha: r.commit?.oid,
    });
  }
  return rows;
}
