import React, { useState, useRef } from "react";
import { createRoot } from "react-dom/client";
import {
  key,
  type Tour,
  type Snapshot,
  type Step,
} from "../../packages/core/index.ts";
import {
  basis,
  changeOrder,
  facts,
  project,
} from "../../packages/player/index.ts";
import "../site/style.css";
function save(name: string, obj: unknown) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([JSON.stringify(obj, null, 2)], { type: "application/json" }),
  );
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
function Studio({ data: d }: { data: Snapshot }) {
  const [tour, set] = useState<Tour>({
    id: crypto.randomUUID(),
    version: 1,
    title: "My tour",
    steps: [],
  });
  const [fragment, suggest] = useState<{ ref: string; text: string } | null>(
    null,
  );
  const [ref, choose] = useState(d.items[0]?.id);
  const [message, notify] = useState(""),
    [q, query] = useState(""),
    [approval, approve] = useState(false);
  const [index, seek] = useState(0);
  const item = d.items.find((x) => x.id === ref);
  function edit(t: Tour) {
    set(t);
    try {
      localStorage.setItem("draft:" + d.user, JSON.stringify(t));
    } catch {}
    approve(false);
    notify("");
    seek(0);
  }
  function step(i: number, fields: Partial<Step>) {
    edit({
      ...tour,
      steps: tour.steps.map((s, j) => (i === j ? { ...s, ...fields } : s)),
    });
  }
  function restore(t: Tour) {
    try {
      project(t, d.items);
      edit(t);
    } catch {
      notify("Invalid tour or missing evidence. Keep the original file.");
    }
  }
  function publish() {
    try {
      const doc = project(
        {
          ...tour,
          steps: tour.steps.map((s) => ({
            ...s,
            fingerprint: basis(d.items.find((x) => x.id === s.ref)!),
          })),
        },
        d.items,
      );
      const previous = d.tours.filter(
        (t) => !d.demo || !d.items.some((i) => i.id === t.id),
      );
      if (previous.some((t) => t.id === doc.id && t.version >= doc.version))
        throw Error("Increase the version for this tour.");
      save("tours.json", [doc, ...previous]);
      notify(
        "Copy the reviewed file to content/tours.json and rebuild. No files were published.",
      );
    } catch (e) {
      notify(String(e));
    }
  }
  if (!item) return <main>No public items. Check your snapshot.</main>;
  return (
    <main>
      <header>
        <b className="logo">◈ ContribTour Studio</b>
        <span>Local · @{d.user}</span>
        <a href="/preview/" target="_blank">
          Published preview ↗
        </a>
      </header>
      <section>
        <article>
          <h2>1 · Evidence</h2>
          <select value={ref} onChange={(e) => choose(e.target.value)}>
            {d.items.map((x) => (
              <option key={x.id} value={x.id}>
                {key(x)} · {x.kind} · {x.title}
              </option>
            ))}
          </select>
          <p>
            {item.title} · {item.state}
          </p>
          <button
            onClick={() =>
              edit({
                ...tour,
                steps: [
                  ...tour.steps,
                  ...facts(item).map((s) => ({
                    ...s,
                    id: crypto.randomUUID(),
                  })),
                ],
              })
            }
          >
            ＋ Add case
          </button>
          <h3>Ask your model</h3>
          <p>
            Only selected public evidence and the question are sent to your
            configured endpoint.
          </p>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              notify("…");
              try {
                const r = await fetch("/ask", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({
                    question: q,
                    ids: [ref],
                    version: d.version,
                  }),
                });
                const result = await r.json();
                notify(result.answer || "Model disabled or unavailable");
                suggest(result.answer ? { ref, text: result.answer } : null);
              } catch {
                notify("Request failed");
              }
            }}
          >
            <input
              value={q}
              required
              maxLength={300}
              onChange={(e) => query(e.target.value)}
              placeholder="Explain this change"
            />
            <button>Ask</button>
          </form>
          <p role="status">{message}</p>
          {fragment && (
            <button
              onClick={() => {
                edit({
                  ...tour,
                  steps: [
                    ...tour.steps,
                    {
                      id: crypto.randomUUID(),
                      text: fragment.text,
                      ref: fragment.ref,
                      seconds: 12,
                    },
                  ],
                });
                suggest(null);
              }}
            >
              Add AI draft · review required
            </button>
          )}
          <h3>2 · Preview</h3>
          <p>{tour.steps[index]?.text}</p>
          {tour.steps.some(
            (s) =>
              s.fingerprint &&
              s.fingerprint !== basis(d.items.find((x) => x.id === s.ref)!),
          ) && <p>Evidence changed · check your sources before exporting.</p>}
          <button disabled={!index} onClick={() => seek(index - 1)}>
            ←
          </button>{" "}
          {tour.steps.length ? index + 1 : 0}/{tour.steps.length}{" "}
          <button
            disabled={index + 1 >= tour.steps.length}
            onClick={() => seek(index + 1)}
          >
            →
          </button>
          <h3>3 · Export</h3>
          <button
            onClick={() => {
              try {
                restore(
                  JSON.parse(localStorage.getItem("draft:" + d.user) || "null"),
                );
              } catch {
                notify("No saved draft");
              }
            }}
          >
            Restore browser draft
          </button>
          <button onClick={() => save("private-draft.json", tour)}>
            Save draft
          </button>
          <label>
            {" "}
            Import draft
            <input
              type="file"
              accept=".json"
              onChange={async (e) => {
                try {
                  restore(JSON.parse(await e.target.files![0].text()));
                } catch {
                  notify("Unreadable file");
                }
              }}
            />
          </label>
          <p>
            <label>
              <input
                type="checkbox"
                checked={approval}
                onChange={(e) => approve(e.target.checked)}
              />{" "}
              I reviewed all text and sources for public release
            </label>
          </p>
          <button
            className="play"
            disabled={!approval || !tour.steps.length}
            onClick={publish}
          >
            Export approved tours
          </button>
        </article>
        <article>
          <h2>Timeline</h2>
          <input
            aria-label="Title"
            value={tour.title}
            onChange={(e) => edit({ ...tour, title: e.target.value })}
          />{" "}
          v
          <input
            type="number"
            min="1"
            value={tour.version}
            style={{ width: 78 }}
            onChange={(e) => edit({ ...tour, version: Number(e.target.value) })}
          />
          {d.tours.map((t) => (
            <button
              key={t.id + t.version}
              onClick={() =>
                restore({
                  ...t,
                  id: d.demo ? crypto.randomUUID() : t.id,
                  version: t.version + 1,
                })
              }
            >
              Edit · {t.title}
            </button>
          ))}
          {tour.steps.map((s, i) => {
            const source = d.items.find((x) => x.id === s.ref)!;
            return (
              <aside key={s.id}>
                <small>
                  {i + 1} · {key(source)}
                </small>
                <div className="row">
                  <button onClick={() => edit(changeOrder(tour, i, i - 1))}>
                    ↑
                  </button>
                  <button onClick={() => edit(changeOrder(tour, i, i + 1))}>
                    ↓
                  </button>
                  <input
                    type="number"
                    min={1}
                    max={600}
                    aria-label="seconds"
                    style={{ width: 86 }}
                    value={s.seconds}
                    onChange={(e) => step(i, { seconds: +e.target.value })}
                  />{" "}
                  s
                  <button
                    onClick={() =>
                      edit({
                        ...tour,
                        steps: tour.steps.filter((x) => x !== s),
                      })
                    }
                  >
                    Remove
                  </button>
                </div>
                <textarea
                  style={{ width: "100%" }}
                  rows={3}
                  value={s.text}
                  onChange={(e) => step(i, { text: e.target.value })}
                />
                <textarea
                  style={{ width: "100%" }}
                  value={s.zh || ""}
                  placeholder="中文（可选）"
                  onChange={(e) => step(i, { zh: e.target.value })}
                />
                <select
                  aria-label="Source"
                  value={s.source || ""}
                  onChange={(e) => step(i, { source: e.target.value })}
                >
                  <option value="">Primary record</option>
                  {[
                    source.url,
                    ...source.evidence.map((e) => e.url),
                    ...source.issues.map((e) => e.url),
                  ]
                    .filter(Boolean)
                    .map((url, j) => (
                      <option key={j} value={url}>
                        {url}
                      </option>
                    ))}
                </select>
              </aside>
            );
          })}
        </article>
      </section>
    </main>
  );
}
fetch("/data.json")
  .then((r) => r.json())
  .then((data) =>
    createRoot(document.querySelector("#root")!).render(<Studio data={data} />),
  );
