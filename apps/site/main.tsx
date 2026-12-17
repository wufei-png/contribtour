import React, { useState, useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import {
  stats,
  matches,
  key,
  type Activity,
  type Tour,
  type Snapshot,
} from "../../packages/core/index.ts";
import { basis, facts, timeline } from "../../packages/player/index.ts";
import { engines, render } from "./charts.js";
import "./style.css";

const query = () => new URLSearchParams(location.hash.slice(1));
function App({ data: d }: { data: Snapshot }) {
  const [url, setUrl] = useState(query),
    [limit, more] = useState(150);
  const [running, play] = useState(false),
    [speed, rate] = useState(1),
    [elapsed, seek] = useState(0);
  const [panel, setPanel] = useState(""),
    [question, ask] = useState(""),
    [reply, respond] = useState(""),
    [scope, lock] = useState(true);
  const [refs, cite] = useState<string[]>([]);
  const [copied, copy] = useState(false),
    [error, fail] = useState(false);
  const mount = useRef<HTMLDivElement>(null),
    abort = useRef<AbortController | null>(null);
  const read = (k: string) => url.get(k) || "";
  const zh =
    read("lang") === "zh" ||
    (!read("lang") && navigator.language.startsWith("zh"));
  const t = (en: string, cn: string) => (zh ? cn : en);
  const all = d.items;
  const get = (id: string) => all.find((i) => i.id === id);
  const assigned = new Set(d.tours.flatMap((x) => x.steps.map((s) => s.ref)));
  const auto = all
    .filter((x) => !assigned.has(x.id))
    .map((x) => ({ id: x.id, version: 1, title: x.title, steps: facts(x) }));
  const tours: Tour[] = [...d.tours, ...auto];
  const primary = tours
    .filter(
      (tour, i) =>
        i ===
        tours.findIndex(
          (x) => get(x.steps[0].ref)?.repo === get(tour.steps[0].ref)?.repo,
        ),
    )
    .slice(0, 3);
  const overview: Tour = {
    id: "overview",
    version: 1,
    title: t("Portfolio tour", "个人导览"),
    steps: primary.flatMap((t) =>
      t.steps.map((s) => ({ ...s, id: t.id + "-" + s.id })),
    ),
  };
  const find = (id: string) =>
    [overview, ...tours].find(
      (x) =>
        x.id === id &&
        (!read("version") || x.version === Number(read("version"))),
    );
  const doc = find(read("tour")) || primary[0];
  const idx = Math.max(
    0,
    doc?.steps.findIndex((s) => s.id === read("step")) ?? 0,
  );
  const step = doc?.steps[idx],
    item = step && get(step.ref);
  const changed = !!(
    step?.fingerprint &&
    item &&
    step.fingerprint !== basis(item)
  );
  const view = Object.hasOwn(engines, read("view")) ? read("view") : "map";
  const current = get(read("item")) || item!;
  const repo = read("repo"),
    q = read("q"),
    kind = read("kind"),
    actor = d.network ? read("actor") : "";
  const filtered = all.filter(
    (x) =>
      (!repo || x.repo === repo) &&
      (!actor || x.actors.some((a) => a.name === actor)) &&
      (!kind || x.kind === kind || x.state === kind) &&
      matches(x, q),
  );
  const groups = new Map<string, Activity[]>();
  for (const r of filtered) {
    if (!groups.has(r.repo)) groups.set(r.repo, []);
    groups.get(r.repo)!.push(r);
  }
  const totals = stats(filtered);
  const labels = zh
    ? ["仓库", "PR", "已合并", "Issue", "评审", "关闭他人问题"]
    : ["Repos", "PRs", "Merged", "Issues", "Reviews", "Community fixes"];
  function change(obj: Record<string, string>, replace = false) {
    const p = new URLSearchParams(url);
    for (const [k, v] of Object.entries(obj)) v ? p.set(k, v) : p.delete(k);
    history[replace ? "replaceState" : "pushState"](
      null,
      "",
      "#" + p.toString(),
    );
    setUrl(p);
  }
  const clear = { item: "", actor: "", repo: "", q: "", kind: "" };
  function jump(tour: Tour, i = 0, start = false) {
    abort.current?.abort();
    respond("");
    setPanel("");
    seek(0);
    play(start);
    change(
      {
        ...clear,
        tour: tour.id,
        version: String(tour.version),
        step: tour.steps[i].id,
      },
      start,
    );
  }
  function inspect(id: string) {
    play(false);
    setPanel("proof");
    change({ item: id });
  }
  function pick(id: string) {
    if (get(id)) inspect(id);
    else {
      play(false);
      change({ repo: id === "author" ? "" : id, item: "" });
    }
  }
  function show(name: string) {
    abort.current?.abort();
    cite([]);
    respond("");
    play(false);
    setPanel(panel === name ? "" : name);
  }
  useEffect(() => {
    document.body.dataset.user = d.user;
    document.documentElement.lang = zh ? "zh-CN" : "en";
  }, [zh]);
  useEffect(() => {
    function back() {
      play(false);
      seek(0);
      setPanel("");
      setUrl(query());
    }
    window.addEventListener("popstate", back);
    return () => window.removeEventListener("popstate", back);
  }, []);
  useEffect(() => {
    if (!running || !step) return;
    if (changed) {
      play(false);
      return;
    }
    const base = performance.now();
    const timer = setInterval(() => {
      const e = elapsed + (performance.now() - base) * speed;
      if (e >= timeline(step.seconds, 1)) {
        clearInterval(timer);
        if (idx + 1 < doc.steps.length) jump(doc, idx + 1, true);
        else {
          seek(0);
          play(false);
        }
      } else seek(e);
    }, 100);
    return () => clearInterval(timer);
  }, [running, step?.id, speed, url]);
  useEffect(() => {
    const target = mount.current;
    if (!target) return;
    let closed = false,
      cleanup: (() => void) | undefined;
    fail(false);
    target.replaceChildren();
    const spin = document.querySelector<HTMLButtonElement>("#spin")!;
    spin.hidden = true;
    if (!groups.size) return;
    const focus = repo || (groups.size === 1 ? filtered[0].repo : "");
    const entries = [...groups].sort(
      (a, b) =>
        Number(b[0] === current?.repo) - Number(a[0] === current?.repo) ||
        b[1].length - a[1].length,
    );
    let left = 80;
    const graph = entries.slice(0, 24).map(([name, rows], i) => {
      const limit = focus
        ? 80
        : Math.min(
            15,
            Math.max(1, Math.floor(left / (Math.min(entries.length, 24) - i))),
          );
      const members = [...rows]
        .sort(
          (a, b) => Number(b.id === current?.id) - Number(a.id === current?.id),
        )
        .slice(0, limit);
      left -= members.length;
      return [
        name,
        members.map((x) => ({
          ...x,
          type:
            x.kind === "issue"
              ? "issue"
              : x.state === "MERGED"
                ? "merged"
                : x.state === "OPEN"
                  ? "open"
                  : "closed",
          related: [],
          targets: x.issues
            .filter((e) => e.direct)
            .map((e) => all.find((a) => key(a) === e.name)?.id)
            .filter(Boolean),
        })),
      ];
    });
    engines[view]
      .load()
      .then(() => {
        if (!closed)
          cleanup = render(view, target, graph, focus, current?.id || "", pick);
      })
      .catch(() => {
        if (!closed) fail(true);
      });
    return () => {
      closed = true;
      cleanup?.();
      target.replaceChildren();
    };
  }, [url]);
  function download() {
    const lines = [
      "# " + doc.title,
      ...doc.steps.map((s) => {
        const i = get(s.ref)!;
        return (
          "- " +
          ((zh && s.zh) || s.text) +
          " — " +
          key(i) +
          " " +
          (s.source || i.url)
        );
      }),
    ];
    const a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob([lines.join("\n\n")], { type: "text/markdown" }),
    );
    a.download = "tour.md";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  async function submit() {
    abort.current?.abort();
    cite([]);
    const controller = new AbortController();
    abort.current = controller;
    const rows = scope ? [current] : filtered;
    const local = rows.filter((i) => matches(i, question));
    if (!d.ask) {
      respond(
        local
          .map((x) => key(x) + " " + x.title)
          .slice(0, 5)
          .join("\n") ||
          t(
            "No matching records. Try a keyword.",
            "没有匹配记录，请试试关键词。",
          ),
      );
      return;
    }
    respond("…");
    try {
      const res = await fetch(d.ask, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question,
          ids: rows.slice(0, 80).map((x) => x.id),
          version: d.version,
        }),
        signal: AbortSignal.any([
          controller.signal,
          AbortSignal.timeout(30000),
        ]),
      });
      const result = await res.json();
      if (!res.ok) throw Error();
      if (controller.signal.aborted) return;
      respond(
        result.answer +
          "\n" +
          result.ids.map((id: string) => key(get(id)!)).join(" · "),
      );
      cite(result.ids);
      if (result.action === "focus" && result.ids[0])
        change({ item: result.ids[0] });
      if (result.action === "compare") setPanel("compare");
    } catch {
      if (!controller.signal.aborted)
        respond(
          t("Offline · see evidence below", "服务不可用，请查看下方证据"),
        );
    }
  }
  if (!item)
    return (
      <main>
        <h1>ContribTour</h1>
        {t(
          "No public contributions in this scope. Check your account and filters.",
          "当前范围暂无公开记录，请检查账号与筛选。",
        )}
      </main>
    );
  const bad =
    read("tour") &&
    (!find(read("tour")) ||
      String(doc.version) !== read("version") ||
      !doc.steps.some((s) => s.id === read("step")));
  if (bad)
    return (
      <main>
        <h1>{t("Tour version unavailable", "导览版本不可用")}</h1>
        <button onClick={() => jump(primary[0])}>
          {t("Open latest portfolio", "查看最新作品集")}
        </button>
      </main>
    );
  const badge = (r: Activity) => (
    <small className={r.state}>
      {r.kind.toUpperCase()} #{r.number} · {r.state}
    </small>
  );
  return (
    <main>
      <header>
        <b className="logo">
          <em>◈</em> ContribTour
        </b>
        <span>
          @{d.user}　{d.demo ? t("Fictional demo", "合成数据演示") : ""}
        </span>
        <button
          onClick={() => {
            navigator.clipboard
              .writeText(location.href)
              .then(() => {
                copy(true);
                setTimeout(() => copy(false), 1800);
              })
              .catch(() => prompt("URL", location.href));
          }}
        >
          {copied ? "✓" : t("Share ↗", "分享 ↗")}
        </button>
        <button onClick={() => change({ lang: zh ? "en" : "zh" })}>
          {zh ? "EN" : "中文"}
        </button>
        <a href="https://github.com/wufei-png/contribtour">GitHub ↗</a>
      </header>
      <div className="hero">
        <div>
          <small>01　/　{t("GUIDED PORTFOLIO", "个人技术作品集")}</small>
          <h1>{t("Follow the evidence.", "从贡献到证据。")}</h1>
        </div>
        <button className="play" onClick={() => jump(overview, 0, true)}>
          ▶　{t("Play portfolio", "播放个人导览")}
        </button>
      </div>
      <div className="cases">
        {primary.map((tour) => (
          <button
            className="card"
            key={tour.id}
            aria-pressed={tour.id === doc.id}
            onClick={() => jump(tour)}
          >
            <small>{get(tour.steps[0].ref)?.repo}　↗</small>
            <strong>{tour.title}</strong>
          </button>
        ))}
      </div>
      <section>
        <article>
          <div className="row">
            {badge(item)} <button onClick={download}>↓ MD</button>
          </div>
          <h2>{doc.title}</h2>
          <div className="row">
            <small>
              {idx + 1} / {doc.steps.length}　{item.repo}
            </small>
            <small>{Math.floor(elapsed / 1000)}s</small>
          </div>
          <progress value={elapsed} max={step.seconds * 1000} />
          <p className="caption">
            {changed
              ? t(
                  "Historical text · evidence changed. Review before continuing.",
                  "历史讲解 · 证据已变化，需复核。",
                )
              : (zh && step.zh) || step.text}
          </p>
          {changed && (
            <details>
              <summary>{t("Historical text", "查看旧稿")}</summary>
              {step.text}
            </details>
          )}
          {step.source && (
            <a rel="noreferrer" target="_blank" href={step.source}>
              {t("Source", "依据")} ↗
            </a>
          )}
          <div className="controls">
            <button disabled={!idx} onClick={() => jump(doc, idx - 1)}>
              ←
            </button>
            <button
              disabled={changed}
              className="play"
              onClick={() => play(!running)}
            >
              {running ? t("Ⅱ Pause", "Ⅱ 暂停") : t("▶ Play", "▶ 播放")}
            </button>
            <button
              disabled={idx === doc.steps.length - 1}
              onClick={() => jump(doc, idx + 1)}
            >
              →
            </button>
            <select
              aria-label="Speed"
              value={speed}
              onChange={(e) => rate(Number(e.target.value))}
            >
              {[0.5, 1, 1.5, 2].map((s) => (
                <option value={s} key={s}>
                  {s}×
                </option>
              ))}
            </select>
          </div>
          <div className="row actions">
            <button onClick={() => show("proof")}>
              {t("Evidence", "核验证据")}
            </button>
            <button onClick={() => show("ask")}>
              {d.ask ? "Ask AI" : t("Search", "搜索")}
            </button>
            <button onClick={() => show("compare")}>
              {t("Compare", "对比")}
            </button>
          </div>
          {panel && (
            <aside>
              <button
                onClick={() => {
                  abort.current?.abort();
                  setPanel("");
                  respond("");
                  change(clear);
                }}
              >
                ↶ {t("Back to tour", "返回讲解")}
              </button>
              {panel === "ask" && (
                <>
                  <p>
                    {d.ask
                      ? t("Sent to a model service", "将发往模型服务")
                      : t("Keyword search · AI off", "关键词检索 · AI 已关闭")}
                  </p>
                  <label>
                    <input
                      type="checkbox"
                      checked={scope}
                      onChange={() => {
                        abort.current?.abort();
                        cite([]);
                        respond("");
                        lock(!scope);
                      }}
                    />
                    {t("Selected item only", "限定当前记录")}
                  </label>
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      submit();
                    }}
                  >
                    <input
                      required
                      value={question}
                      maxLength={300}
                      placeholder={t("Search or ask…", "搜索或提问…")}
                      onChange={(e) => ask(e.target.value)}
                    />
                    <button>↗</button>
                  </form>
                  <p aria-live="polite">{reply}</p>
                  {refs.map((id) => (
                    <button key={id} onClick={() => inspect(id)}>
                      {key(get(id)!)}
                    </button>
                  ))}
                </>
              )}
              {panel === "compare" && (
                <>
                  <p>{reply}</p>
                  {[
                    current,
                    ...all
                      .filter(
                        (x) => x.id !== current.id && x.topic === current.topic,
                      )
                      .slice(0, 4),
                  ].map((x) => (
                    <button key={x.id} onClick={() => inspect(x.id)}>
                      {key(x)} · {x.state} · {x.title}
                    </button>
                  ))}
                </>
              )}
              <h3>{key(current)}</h3>
              {badge(current)}
              <p>{current.title}</p>
              {current.url && (
                <a target="_blank" rel="noreferrer" href={current.url}>
                  GitHub ↗
                </a>
              )}
              {current.issues.map((x) => (
                <p key={x.name}>
                  {x.url ? (
                    <a href={x.url} target="_blank" rel="noreferrer">
                      {x.name} ↗{" "}
                    </a>
                  ) : (
                    x.name + " "
                  )}
                  {x.title} · {x.state} ·{" "}
                  {x.direct
                    ? t("Direct closure", "直接关闭")
                    : t("Closure unconfirmed", "未确认直接关闭")}
                </p>
              ))}
              {current.actors.map((a) => (
                <span className="person" key={a.name + a.role}>
                  @{a.name} · {a.role}{" "}
                </span>
              ))}
              {current.evidence.map((e, i) => (
                <p key={i}>
                  {e.url ? (
                    <a href={e.url} target="_blank" rel="noreferrer">
                      {e.label} ↗
                    </a>
                  ) : (
                    e.label
                  )}
                </p>
              ))}
              <button
                onClick={() =>
                  jump(
                    tours.find((x) =>
                      x.steps.some((s) => s.ref === current.id),
                    )!,
                  )
                }
              >
                {t("Open case", "进入案例")}
              </button>
            </aside>
          )}
        </article>
        <div className="canvas">
          <div className="row">
            <div>
              {["map", "space", "sun"].map((v, i) => (
                <button
                  aria-pressed={view === v}
                  key={v}
                  data-view={v}
                  onClick={() => change({ view: v })}
                >
                  {
                    (zh
                      ? ["关系图", "3D 星图", "旭日图"]
                      : ["Network", "3D", "Sunburst"])[i]
                  }
                </button>
              ))}
            </div>
            <button id="spin" hidden>
              Rotate
            </button>
            <button onClick={() => change(clear)}>{t("Reset", "全景")}</button>
          </div>
          <div id="scene">
            <div ref={mount} id="stage" />
            <div id="tip" hidden />
            {(error || !filtered.length) && (
              <p>
                {error
                  ? t(
                      "View unavailable · use list below",
                      "图形不可用，请用列表",
                    )
                  : t("No results", "暂无结果")}
              </p>
            )}
          </div>
          <small>
            {t(
              "Select a node · Up to 80 activities / 24 repos",
              "点选节点 · 最多显示 80 条活动 / 24 个仓库",
            )}
          </small>
        </div>
      </section>
      <div className="hero">
        <h2>{t("Explore contributions", "贡献探索")}</h2>
        <small>
          {new Date(d.at).toLocaleString()}{" "}
          {Date.now() - Date.parse(d.at) > 64800000 ? " · ⚠ stale" : ""}
        </small>
      </div>
      <div className="stats">
        {totals.map((v, i) => (
          <div key={i}>
            <strong>{v}</strong>
            {labels[i]}
          </div>
        ))}
      </div>
      <div className="filters">
        {[...new Set(all.map((i) => i.topic))].map((topic) => (
          <button key={topic} onClick={() => change({ q: topic || "" })}>
            {topic}
          </button>
        ))}
      </div>
      <div className="filters">
        <input
          type="search"
          value={q}
          onChange={(e) => {
            play(false);
            change({ q: e.target.value }, true);
          }}
          placeholder={t("Title, repo, #number", "标题、仓库、编号")}
        />
        <select
          value={kind}
          aria-label="State"
          onChange={(e) => change({ kind: e.target.value })}
        >
          <option value="">{t("All roles", "全部")}</option>
          {["pr", "issue", "review", "MERGED", "OPEN", "CLOSED"].map((k) => (
            <option key={k}>{k}</option>
          ))}
        </select>
        {d.network && (
          <select
            value={actor}
            aria-label="Collaborators"
            onChange={(e) => change({ actor: e.target.value })}
          >
            <option value="">{t("Collaborators", "协作账号")}</option>
            {[...new Set(all.flatMap((i) => i.actors.map((a) => a.name)))].map(
              (n) => (
                <option key={n}>{n}</option>
              ),
            )}
          </select>
        )}
        <button onClick={() => change(clear)}>
          {repo || t("Clear", "清空")} ×
        </button>
      </div>
      {d.partial.length > 0 && (
        <details>
          <summary>
            {t("Coverage limits", "覆盖缺口")} ({d.partial.length})
          </summary>
          {d.partial.join(" · ")}
        </details>
      )}
      <div className="list">
        {filtered.slice(0, limit).map((x) => (
          <button
            key={x.id}
            className="entry"
            onClick={() => {
              const tour = tours.find((y) =>
                y.steps.some((s) => s.ref === x.id),
              )!;
              jump(
                tour,
                tour.steps.findIndex((s) => s.ref === x.id),
              );
              window.scrollTo(0, 0);
            }}
          >
            <small>{x.repo}</small>
            <span>{x.title}</span>
            {badge(x)}
          </button>
        ))}
      </div>
      {filtered.length > limit && (
        <button onClick={() => more(limit + 150)}>{t("More", "更多")}</button>
      )}
      <footer>
        {filtered.length > limit ? limit + " / " : ""}
        {filtered.length} ·{" "}
        {t("Topic suggestions are rule-based.", "主题由规则推荐。")}{" "}
        {d.demo ? t("All records are fictional.", "当前全部为虚构示例。") : ""}
      </footer>
    </main>
  );
}
fetch("data.json", { cache: "no-cache" })
  .then((r) => r.json())
  .then((data) =>
    createRoot(document.querySelector("#root")!).render(<App data={data} />),
  )
  .catch(
    () =>
      (document.querySelector("#root")!.textContent = "Snapshot unavailable"),
  );
