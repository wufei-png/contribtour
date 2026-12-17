import { DatabaseSync } from "node:sqlite";
import type { Activity } from "../../packages/core/index.ts";

// GitHub is revalidated first. Incremental writes start only for complete snapshots.
// History stores status and content version, not copies of comments or old drafts.
export function reconcile(
  db: DatabaseSync,
  items: Activity[],
  version: string,
  at: string,
) {
  const fts = Boolean(
    db
      .prepare("select sqlite_compileoption_used('ENABLE_FTS5') as enabled")
      .get()?.enabled,
  );
  const changes = { added: 0, updated: 0, removed: 0 };
  db.exec("BEGIN IMMEDIATE");
  try {
    db.exec(`CREATE TABLE IF NOT EXISTS activity(id TEXT PRIMARY KEY,body TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS events(seq INTEGER PRIMARY KEY,id TEXT,oldState TEXT,newState TEXT,version TEXT,at TEXT);
 CREATE INDEX IF NOT EXISTS by_object ON events(id,seq);
 CREATE TABLE IF NOT EXISTS watermark(singleton INTEGER PRIMARY KEY,version TEXT,at TEXT)`);
    if (fts)
      db.exec(
        "CREATE VIRTUAL TABLE IF NOT EXISTS search USING fts5(id UNINDEXED,title,repo)",
      );
    const prior = new Map(
      db
        .prepare("SELECT id,body FROM activity")
        .all()
        .map((r) => [r.id as string, r.body as string]),
    );
    const insert = db.prepare("INSERT OR REPLACE INTO activity VALUES(?,?)");
    const log = db.prepare(
      "INSERT INTO events(id,oldState,newState,version,at) VALUES (?,?,?,?,?)",
    );
    const unindex = fts ? db.prepare("DELETE FROM search WHERE id=?") : null;
    const index = fts ? db.prepare("INSERT INTO search VALUES(?,?,?)") : null;
    const seen = new Set<string>();
    for (const row of items) {
      if (!row.id || seen.has(row.id))
        throw Error("Invalid or duplicate activity");
      seen.add(row.id);
      const old = prior.get(row.id);
      prior.delete(row.id);
      const body = JSON.stringify(row);
      if (old === body) continue;
      changes[old ? "updated" : "added"]++;
      insert.run(row.id, body);
      log.run(
        row.id,
        old ? JSON.parse(old).state : null,
        row.state,
        version,
        at,
      );
      if (old) unindex?.run(row.id);
      index?.run(row.id, row.title, row.repo);
    }
    const del = db.prepare("DELETE FROM activity WHERE id=?"),
      forget = db.prepare("DELETE FROM events WHERE id=?");
    for (const id of prior.keys()) {
      del.run(id);
      forget.run(id);
      unindex?.run(id);
      changes.removed++;
    }
    db.prepare("INSERT OR REPLACE INTO watermark VALUES(1,?,?)").run(
      version,
      at,
    );
    db.exec("COMMIT");
    return changes;
  } catch (e) {
    db.exec("ROLLBACK");
    throw e;
  }
}
