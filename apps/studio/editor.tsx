import { ArrowLeft } from "lucide-react";
import { PatchPanel } from "./patch-panel.tsx";
import { BatchVoice } from "./batch-voice.tsx";
import { CameraEditor } from "./camera.tsx";
import { engineeringCase, refreshCase } from "../../packages/player/case.ts";
import { Claims } from "../../packages/player/inspector.tsx";
import { retained } from "../../packages/player/claims.ts";
import { hint, Hints } from "../../packages/player/controls.tsx";
import {
  Undo2,
  Redo2,
  Languages,
  ExternalLink,
  FilePlus2,
  History,
  Download,
  Upload,
  Database,
  MonitorPlay,
  TextCursorInput,
  Clapperboard,
  FolderOpen,
  Plus,
  Layers3,
  Sparkles,
  Send,
  X,
  ClipboardCheck,
  Activity,
  ChevronRight,
  Play,
  Pause,
  SkipBack,
  SkipForward,
  ZoomIn,
  AudioLines,
  Paperclip,
  GitBranch,
  Mic,
  CodeXml,
  Captions,
  ArrowUp,
  ArrowDown,
  Copy,
  Trash2,
  FileCheck2,
  HardDrive,
  CheckCheck,
  GripVertical,
} from "lucide-react";
import { Brand } from "../../packages/player/brand.tsx";
import { VoicePanel } from "./voice-panel.tsx";
import { Planner } from "./planner.tsx";
import { Subtitles } from "./subtitles.tsx";
import { Mixer } from "./mixer.tsx";
import { captionAt } from "../../packages/player/captions.ts";
import { Excerpt } from "../../packages/player/excerpt.tsx";
import { AudioTrack, Mix } from "../../packages/player/audio.tsx";
import { evidenceLine } from "../../packages/core/tools.ts";
import { Narrate } from "../../packages/player/speech.tsx";
import React, { useState, useRef, useEffect, useMemo } from "react";
import { createRoot } from "react-dom/client";
import {
  key,
  matches,
  type Tour,
  type Snapshot,
  type Step,
} from "../../packages/core/index.ts";
import {
  revision,
  outdated,
  conflict,
  expectations,
  changeOrder,
  project,
  validate,
  scenes,
} from "../../packages/player/index.ts";
import { Stage, clock, cue } from "../../packages/player/stage.tsx";
import "../site/style.css";
import "./studio.css";

declare const __PORTABLE__: boolean;
function save(name: string, obj: unknown) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([JSON.stringify(obj, null, 2)], { type: "application/json" }),
  );
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
const blank = (): Tour => ({
  id: crypto.randomUUID(),
  version: 1,
  title: "My tour",
  steps: [],
});
type Frame = { tour: Tour; index: number };
type Reply = { ref: string; question: string; text: string };
function Studio({ data: d }: { data: Snapshot }) {
  const [tour, set] = useState<Tour>(() => ({
    ...blank(),
    title: navigator.language.startsWith("zh") ? "我的导览" : "My tour",
  }));
  const [index, seek] = useState(0),
    [elapsed, time] = useState(0),
    [running, play] = useState(false);
  const [filter, search] = useState(""),
    [ref, choose] = useState(d.items[0]?.id);
  const [zh, language] = useState(navigator.language.startsWith("zh"));
  const t = (en: string, cn: string) => (zh ? cn : en);
  const [message, notify] = useState(""),
    [approval, approve] = useState(false),
    [saved, cache] = useState(false);
  const [fragment, suggest] = useState<Reply | null>(null),
    [q, query] = useState(""),
    [busy, wait] = useState(false);
  const pending = useRef<AbortController | null>(null);
  const undo = useRef<Frame[]>([]),
    redo = useRef<Frame[]>([]),
    drag = useRef(-1);
  const by = useMemo(() => new Map(d.items.map((i) => [i.id, i])), [d]);
  const lookup = (id: string) => by.get(id);
  const hits = useMemo(
    () => d.items.filter((i) => matches(i, filter)),
    [d, filter],
  );
  const item = hits.find((x) => x.id === ref) || hits[0];
  const [draftTime, holdDraft] = useState<number | null>(null);
  const active = draftTime === null ? tour.steps[index] : undefined;
  function returnToDraft() {
    play(false);
    time(draftTime ?? 0);
    holdDraft(null);
  }
  const target = active && lookup(active.ref);
  // Timeline navigation switches the evidence scope. Editing the library
  // selection alone still lets the author bring in a different case.
  useEffect(() => {
    if (!target) return;
    choose(target.id);
    search((old) => (matches(target, old) ? old : ""));
  }, [target?.id, active?.id, tour.id]);
  const sample = useMemo(() => (item ? engineeringCase(item) : []), [item]);
  const [sampleIndex, setSample] = useState(0);
  const preview = active ? tour.steps : sample;
  const cursor = active
    ? index
    : Math.min(sampleIndex, Math.max(0, sample.length - 1));
  function previewAt(i: number) {
    play(false);
    time(0);
    setSample(i);
  }
  useEffect(() => {
    if (!active) previewAt(0);
  }, [item?.id]);
  const current = preview[cursor];
  const duration = tour.steps.reduce((n, s) => n + s.seconds, 0);
  const storage = "draft:" + d.user;
  function navigate(section: string) {
    const el = document.getElementById(section);
    el?.scrollIntoView({ block: "start" });
    el?.focus({ preventScroll: true });
  }
  useEffect(() => {
    document.documentElement.lang = zh ? "zh-CN" : "en";
    const pause = () => {
      if (document.hidden) play(false);
    };
    document.addEventListener("visibilitychange", pause);
    return () => document.removeEventListener("visibilitychange", pause);
  }, [zh]);
  function stop(i: number) {
    holdDraft(null);
    play(false);
    seek(i);
    time(0);
  }
  function apply(frame: Frame) {
    set(frame.tour);
    stop(frame.index);
    const next = frame.tour.steps[frame.index];
    if (next && active?.id === next.id && frame.tour.id === tour.id)
      time(Math.max(0, Math.min(elapsed, next.seconds * 1000)));
    approve(false);
    notify("");
    try {
      if (!__PORTABLE__ && frame.tour.steps.length) {
        try {
          validate(frame.tour, d.items);
        } catch {
          cache(false);
          notify(
            t(
              "Invalid edit · last restorable draft retained",
              "当前编辑无效，保留上次可恢复草稿",
            ),
          );
          return;
        }
        const prior = localStorage.getItem(storage);
        if (prior && JSON.parse(prior).id !== frame.tour.id)
          localStorage.setItem(storage + ":previous", prior);
        localStorage.setItem(storage, JSON.stringify(frame.tour));
      }
      cache(!__PORTABLE__ && frame.tour.steps.length > 0);
    } catch {
      cache(false);
      notify(
        t(
          "Browser storage unavailable. Save a draft file.",
          "浏览器存储不可用，请下载草稿。",
        ),
      );
    }
  }
  function edit(next: Tour, i = index) {
    if (
      next.steps.length &&
      (next.id !== tour.id || next.steps.length > tour.steps.length) &&
      matchMedia("(max-width:1060px)").matches
    )
      requestAnimationFrame(() => navigate("preview"));
    undo.current = [...undo.current.slice(-59), { tour, index }];
    redo.current = [];
    apply({
      tour: next,
      index: Math.max(0, Math.min(i, next.steps.length - 1)),
    });
  }
  function travel(back: boolean) {
    const from = back ? undo : redo,
      to = back ? redo : undo;
    const frame = from.current.pop();
    if (frame) {
      to.current.push({ tour, index });
      apply(frame);
    }
  }
  function move(i: number, j: number) {
    if (
      i !== j &&
      i >= 0 &&
      i < tour.steps.length &&
      j >= 0 &&
      j < tour.steps.length
    )
      edit(changeOrder(tour, i, j), j);
  }
  function patch(fields: Partial<Step>) {
    if (!active) return;
    if (
      active.provenance === "record" &&
      (("text" in fields && fields.text !== active.text) ||
        ("zh" in fields && fields.zh !== active.zh))
    )
      fields.provenance = "author";
    if (
      active.anchors &&
      (fields.text !== undefined || fields.zh !== undefined)
    )
      fields.anchors = retained(active, fields);
    if (
      fields.text !== undefined &&
      fields.text !== active.text &&
      /^voice-[a-f0-9]{64}\.wav$/.test(active.audioEn ?? "")
    )
      fields.audioEn = undefined;
    if (
      fields.zh !== undefined &&
      fields.zh !== active.zh &&
      /^voice-[a-f0-9]{64}\.wav$/.test(active.audioZh ?? "")
    )
      fields.audioZh = undefined;
    if (active.voiceTimes) {
      const times = { ...active.voiceTimes };
      if ("text" in fields || "audioEn" in fields) delete times.en;
      if ("zh" in fields || "audioZh" in fields) delete times.zh;
      fields.voiceTimes = times;
    }
    edit({
      ...tour,
      steps: tour.steps.map((s, i) => (i === index ? { ...s, ...fields } : s)),
    });
  }
  function restore(doc: Tour, at = 0) {
    try {
      project(doc, d.items);
      edit(doc, at);
    } catch {
      notify(
        t(
          "Invalid document or missing evidence. Original file preserved.",
          "文档无效或证据缺失，原文件保留。",
        ),
      );
    }
  }
  function publish() {
    try {
      const doc = project(
        {
          ...tour,
          steps: tour.steps.map((s) => ({
            ...s,
            revision: revision(s, lookup(s.ref)!),
            fingerprint: undefined,
          })),
        },
        d.items,
      );
      const previous = d.tours
        .filter((x) => !x.previewOnly && (!d.demo || !by.has(x.id)))
        .map((x) => project(x, d.items));
      if (previous.some((x) => x.id === doc.id && x.version >= doc.version))
        throw Error("Increase the version before export.");
      save("tours.json", [doc, ...previous]);
      notify(
        t(
          "Exported. Review content/tours.json before committing.",
          "已导出，请复核后替换 content/tours.json 并提交。",
        ),
      );
    } catch (e) {
      notify(String(e));
    }
  }
  useEffect(() => {
    if (!running || !current) return;
    const base = performance.now() - elapsed;
    const timer = setInterval(() => {
      const v = performance.now() - base;
      if (v < current.seconds * 1000) time(v);
      else if (!active) {
        if (cursor + 1 < preview.length) {
          setSample(cursor + 1);
          time(0);
        } else previewAt(0);
      } else if (index + 1 < tour.steps.length) {
        seek(index + 1);
        time(0);
      } else stop(0);
    }, 100);
    return () => clearInterval(timer);
  }, [running, cursor, tour, current]);
  useEffect(() => {
    const ruler = document.querySelector<HTMLElement>(".ruler>div");
    const selected = ruler?.querySelector<HTMLElement>("[aria-current=true]");
    if (ruler && selected)
      ruler.scrollLeft =
        selected.offsetLeft - (ruler.clientWidth - selected.offsetWidth) / 2;
    const list = document.querySelector<HTMLElement>(".clips");
    const clip = list?.querySelector<HTMLElement>("[aria-current=true]");
    if (
      list &&
      clip &&
      (clip.offsetTop < list.scrollTop ||
        clip.offsetTop + clip.offsetHeight > list.scrollTop + list.clientHeight)
    )
      list.scrollTop = clip.offsetTop - 30;
  }, [index, active?.id]);
  function cancel() {
    pending.current?.abort();
    wait(false);
  }
  useEffect(() => {
    cancel();
    suggest(null);
    query("");
  }, [item?.id]);
  async function ask(e: React.FormEvent) {
    e.preventDefault();
    if (!item || busy) return;
    if (__PORTABLE__) return;
    const req = new AbortController();
    pending.current = req;
    suggest(null);
    wait(true);
    play(false);
    notify("");
    try {
      const res = await fetch("/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question: q,
          previous: fragment?.ref === item.id ? fragment.question : undefined,
          ids: [item.id],
          version: d.version,
        }),
        signal: req.signal,
      });
      const result = await res.json();
      if (req.signal.aborted) return;
      if (
        res.ok &&
        (result.fallback ||
          result.calculated ||
          (result.checks?.length && result.ids.length === 0))
      ) {
        suggest(null);
        notify(result.answer);
        return;
      }
      if (!res.ok || !result.ids?.includes(item.id)) throw Error();
      suggest({ text: result.answer, question: q, ref: item.id });
      query("");
    } catch {
      if (!req.signal.aborted)
        notify(
          t(
            "No verified answer returned. Check endpoint and evidence.",
            "未收到带有效来源的答复，请检查端点与证据。",
          ),
        );
    } finally {
      if (pending.current === req) wait(false);
    }
  }
  const invalid = useMemo(() => {
    if (!tour.steps.length) return "";
    try {
      validate(tour, d.items);
      return "";
    } catch (error) {
      return error instanceof Error ? error.message : "Invalid draft";
    }
  }, [tour, d.items]);
  const conflicts = tour.steps.filter((s) => conflict(s, lookup(s.ref)!));
  const stale = !invalid && tour.steps.some((s) => outdated(s, lookup(s.ref)!));
  const queue = useMemo(
    () =>
      d.tours
        .filter((x, i, list) => i === list.findIndex((y) => y.id === x.id))
        .flatMap((x) =>
          x.steps.flatMap((s, i) =>
            outdated(s, lookup(s.ref)!) ? [{ doc: x, i }] : [],
          ),
        ),
    [d],
  );
  function openRevision(x: Tour, i = 0) {
    restore(
      {
        ...x,
        id: d.demo && by.has(x.id) ? crypto.randomUUID() : x.id,
        version:
          Math.max(
            ...d.tours.filter((t) => t.id === x.id).map((t) => t.version),
          ) + 1,
      },
      i,
    );
  }
  const apple = /Mac|iPhone|iPad/.test(navigator.platform);
  const cmd = apple ? "⌘" : "Ctrl+";
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (e.key === "Escape" && draftTime !== null) {
        returnToDraft();
        return;
      }
      const target = e.target as HTMLElement;
      if (
        e.defaultPrevented ||
        e.altKey ||
        target.closest("input,textarea,select,[contenteditable]")
      )
        return;
      if (e.ctrlKey || e.metaKey) {
        if (e.key.toLowerCase() === "z") {
          e.preventDefault();
          travel(!e.shiftKey);
        }
        return;
      }
      if (!current || target.closest("button,a,summary") || e.shiftKey) return;
      if (e.key === " " && (!active || !invalid)) {
        e.preventDefault();
        if (!e.repeat) play(!running);
      }
      if (e.key === "ArrowLeft" && cursor > 0) {
        e.preventDefault();
        active ? stop(index - 1) : previewAt(cursor - 1);
      }
      if (e.key === "ArrowRight" && cursor + 1 < preview.length) {
        e.preventDefault();
        active ? stop(index + 1) : previewAt(cursor + 1);
      }
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [tour, index, elapsed, running, invalid, cursor, current, draftTime]);
  if (!d.items.length) return <main>No records in this snapshot.</main>;
  return (
    <main className="studio">
      <Hints />
      <header>
        <a
          className="with-icon studio-back"
          href={
            (__PORTABLE__ ? "../" : "/preview/") + "#lang=" + (zh ? "zh" : "en")
          }
          onClick={(e) => {
            if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
            if (
              tour.steps.length &&
              !saved &&
              !confirm(
                t(
                  "Leave without saving this draft?",
                  "草稿尚未保存，确定离开吗？",
                ),
              )
            ) {
              e.preventDefault();
              return;
            }
            if (
              document.referrer &&
              new URL(document.referrer).origin === location.origin &&
              history.length > 1
            ) {
              e.preventDefault();
              history.back();
            }
          }}
        >
          <ArrowLeft />
          {t("Back", "返回")}
        </a>
        <Brand studio />
        <span>
          @{d.user} ·{" "}
          {__PORTABLE__
            ? t("Browser only · download to save", "浏览器草稿 · 请下载保存")
            : t("Local workspace", "本地工作台")}
        </span>
        <button
          className="icon-btn"
          {...hint(t("Undo", "撤销"), cmd + "Z")}
          disabled={!undo.current.length}
          onClick={() => travel(true)}
        >
          <Undo2 />
        </button>
        <button
          className="icon-btn"
          {...hint(t("Redo", "重做"), cmd + (apple ? "⇧" : "Shift+") + "Z")}
          disabled={!redo.current.length}
          onClick={() => travel(false)}
        >
          <Redo2 />
        </button>
        <button
          className="icon-btn"
          {...hint(zh ? "Switch to English" : "切换至中文")}
          onClick={() => language(!zh)}
        >
          <Languages />
        </button>
        <a
          className="with-icon preview-link"
          href={
            (__PORTABLE__ ? "../" : "/preview/") + "#lang=" + (zh ? "zh" : "en")
          }
          target="_blank"
          rel="noreferrer"
        >
          <ExternalLink />
          {t("Site preview", "预览站点")}
        </a>
      </header>
      <div className="toolbar">
        <input
          aria-label="Title"
          value={tour.title}
          onChange={(e) => edit({ ...tour, title: e.target.value })}
        />
        <small>v</small>
        <input
          type="number"
          aria-label="Version"
          min="1"
          value={tour.version}
          onChange={(e) => edit({ ...tour, version: Number(e.target.value) })}
        />
        <span>
          {saved ? <CheckCheck /> : <HardDrive />}{" "}
          {saved
            ? t("Saved locally", "本地已保存")
            : __PORTABLE__
              ? t("In memory", "尚未下载")
              : t("Local draft", "本机草稿")}
        </span>
        <div className="file-tools">
          <button
            className="icon-btn"
            {...hint(t("New tour", "新建导览"))}
            onClick={() =>
              edit({ ...blank(), title: t("My tour", "我的导览") }, 0)
            }
          >
            <FilePlus2 />
          </button>
          {!__PORTABLE__ && (
            <button
              className="icon-btn"
              {...hint(t("Restore browser draft", "恢复浏览器草稿"))}
              onClick={() => {
                try {
                  const saved = localStorage.getItem(storage);
                  if (!saved) {
                    notify(t("No saved draft yet.", "暂无已保存的草稿。"));
                    return;
                  }
                  restore(JSON.parse(saved));
                } catch {
                  notify("No draft");
                }
              }}
            >
              <History />
            </button>
          )}
          <button
            className="icon-btn"
            {...hint(t("Save draft", "下载草稿"))}
            onClick={() => save("private-draft.json", tour)}
          >
            <Download />
          </button>
          <label
            className="load icon-btn"
            data-hint={t("Import draft", "导入草稿")}
          >
            <Upload />
            <input
              aria-label={t("Import draft", "导入草稿")}
              type="file"
              accept=".json"
              onChange={async (e) => {
                const file = e.target.files?.[0];
                e.target.value = "";
                if (!file) return;
                try {
                  restore(JSON.parse(await file.text()));
                } catch {
                  notify("Invalid JSON");
                }
              }}
            />
          </label>
        </div>
      </div>
      {message && (
        <p role="status" className="notice">
          {message}
        </p>
      )}
      <nav className="studio-nav" aria-label={t("Studio panels", "工作区导航")}>
        {[
          ["library", t("Sources", "证据库")],
          ["preview", t("Player", "预览")],
          ["script", t("Script", "文案")],
          ["sequence", t("Sequence", "时间线")],
        ].map(([id, label], i) => (
          <button
            key={id}
            disabled={id === "script" && !active}
            onClick={() => navigate(id)}
          >
            {React.createElement(
              [Database, MonitorPlay, TextCursorInput, Clapperboard][i],
            )}
            {label}
          </button>
        ))}
      </nav>
      <div className="workspace">
        <div className="bin" id="library" tabIndex={-1}>
          <Planner
            model={__PORTABLE__ ? undefined : d.localModel?.model}
            version={d.version}
            rows={hits}
            zh={zh}
            steps={tour.steps}
            append={(steps) =>
              edit(
                { ...tour, steps: [...tour.steps, ...steps] },
                tour.steps.length,
              )
            }
          />
          <h3>
            <Database />
            {t("Evidence", "证据库")}{" "}
            <small>
              {hits.length} / {d.items.length}
            </small>
          </h3>
          <input
            type="search"
            placeholder={t("Repo, title or #number", "仓库、标题或 #编号")}
            value={filter}
            onChange={(e) => search(e.target.value)}
          />
          <select
            aria-label="Evidence"
            value={item?.id || ""}
            onChange={(e) => choose(e.target.value)}
          >
            {hits.map((x) => (
              <option key={x.id} value={x.id}>
                {key(x)} · {x.kind} · {x.title}
              </option>
            ))}
          </select>
          {item ? (
            <>
              <small>
                {item.kind.toUpperCase()} · {item.state} · {item.date}
              </small>
              <h4>{item.title}</h4>
              {active && target?.id !== item.id && (
                <button
                  className="with-icon"
                  onClick={() => {
                    holdDraft(elapsed);
                    setSample(0);
                    time(0);
                    play(true);
                    navigate("preview");
                  }}
                >
                  <Play /> {t("Preview selection", "预览所选案例")}
                </button>
              )}
              {tour.steps.some((s) => s.ref === item.id && s.generated) && (
                <button
                  onClick={() => {
                    const result = refreshCase(tour, item);
                    if (result.updated) edit(result.tour);
                    notify(
                      t("Refreshed", "已更新") +
                        " " +
                        result.updated +
                        " · " +
                        t(
                          "Kept edited or missing steps",
                          "保留作者修改或已失去来源的步骤",
                        ) +
                        " " +
                        result.protectedCount,
                    );
                  }}
                >
                  {t("Refresh generated steps", "刷新自动生成的步骤")}
                </button>
              )}
              {item.url && (
                <a
                  className="original"
                  href={item.url}
                  target="_blank"
                  rel="noreferrer"
                >
                  {t("Original record", "查看原始记录")} <ExternalLink />
                </a>
              )}
              {target && item.id !== target.id && (
                <button
                  onClick={() => {
                    search("");
                    choose(target.id);
                  }}
                >
                  {t("Use step evidence", "使用当前步骤的证据")} · {key(target)}
                </button>
              )}
              <button
                className="play"
                onClick={() =>
                  edit(
                    {
                      ...tour,
                      steps: [
                        ...tour.steps,
                        ...engineeringCase(item).map((s) => ({
                          ...s,
                          id: crypto.randomUUID(),
                        })),
                      ],
                    },
                    tour.steps.length,
                  )
                }
              >
                <Layers3 /> {t("Add case", "加入案例")}
              </button>
              <button
                onClick={() =>
                  edit(
                    {
                      ...tour,
                      steps: [
                        ...tour.steps,
                        {
                          id: crypto.randomUUID(),
                          ref: item.id,
                          text: item.title,
                          seconds: 9,
                        },
                      ],
                    },
                    tour.steps.length,
                  )
                }
              >
                <Plus /> {t("One step", "单步")}
              </button>
              {!__PORTABLE__ && (
                <details open={!!d.localModel}>
                  <summary>
                    <Sparkles /> {t("Evidence assistant", "证据问答")}
                  </summary>
                  {d.localModel ? (
                    <>
                      <small>
                        {d.localModel.model} · {d.localModel.effort}
                      </small>
                      <p>
                        {t(
                          "Sends this record and question to your gateway.",
                          "仅发送所选公开记录和问题。",
                        )}
                      </p>
                      <form onSubmit={ask}>
                        <input
                          required
                          maxLength={300}
                          placeholder={t(
                            "Ask about this record",
                            "就这条证据提问",
                          )}
                          value={q}
                          onChange={(e) => query(e.target.value)}
                        />
                        {busy ? (
                          <button
                            className="icon-btn"
                            {...hint(t("Cancel", "取消"))}
                            key="cancel"
                            type="button"
                            onClick={cancel}
                          >
                            <X />
                          </button>
                        ) : (
                          <button
                            className="icon-btn"
                            {...hint(t("Ask", "提问"))}
                            key="send"
                          >
                            <Send />
                          </button>
                        )}
                      </form>
                      {fragment && fragment.ref === item.id && (
                        <div className="result">
                          <small>{fragment.question}</small>
                          <p>{fragment.text}</p>
                          <small>
                            {t("Check before use", "使用前核对")} ·{" "}
                            {evidenceLine(item, zh)}
                          </small>
                          {item.url && (
                            <a href={item.url} rel="noreferrer" target="_blank">
                              {key(item)} <ExternalLink />
                            </a>
                          )}
                          <button
                            onClick={() =>
                              edit(
                                {
                                  ...tour,
                                  steps: [
                                    ...tour.steps,
                                    {
                                      id: crypto.randomUUID(),
                                      text: fragment.text,
                                      provenance: "analysis",
                                      ref: item.id,
                                      source: item.url,
                                      seconds: 12,
                                    },
                                  ],
                                },
                                tour.steps.length,
                              )
                            }
                          >
                            {t(
                              "Add AI draft · review required",
                              "加入 AI 草稿 · 需复核",
                            )}
                          </button>
                        </div>
                      )}
                    </>
                  ) : (
                    <p>
                      {t(
                        "Off · set MODEL_URL and MODEL in Studio.",
                        "未开启 · 配置 MODEL_URL 和 MODEL 后重启。",
                      )}
                    </p>
                  )}
                </details>
              )}
            </>
          ) : (
            <p>{t("No matches", "无匹配记录")}</p>
          )}
          <details open={queue.length > 0}>
            <summary>
              <ClipboardCheck /> {t("Review queue", "待复核")} · {queue.length}
            </summary>
            {queue.map(({ doc, i }) => (
              <button
                key={doc.id + ":" + i}
                onClick={() => openRevision(doc, i)}
              >
                {doc.title} · {t("Step", "步骤")} {i + 1}
              </button>
            ))}
            {!queue.length && (
              <p>
                {t("All references up to date.", "最新导览没有待复核的引用。")}
              </p>
            )}
          </details>
          {d.changes && (
            <details>
              <summary>
                <Activity /> {t("Recent changes", "变更记录")} ·{" "}
                {d.changes.length}
              </summary>
              {d.changes.map((e, i) => {
                const r = lookup(e.id);
                return (
                  r && (
                    <button
                      key={i}
                      onClick={() => {
                        search("");
                        choose(e.id);
                      }}
                    >
                      {key(r)} ·{" "}
                      {e.oldState === e.newState
                        ? t("Metadata updated", "资料更新")
                        : (e.oldState || t("New", "新增")) +
                          " → " +
                          e.newState}{" "}
                      <small>{e.at.slice(0, 10)}</small>
                    </button>
                  )
                );
              })}
            </details>
          )}
          {!__PORTABLE__ && (
            <button
              onClick={() => {
                try {
                  const old = localStorage.getItem(storage + ":previous");
                  if (old) restore(JSON.parse(old));
                  else notify(t("No previous draft", "没有上一份草稿"));
                } catch {
                  notify(t("Cannot read draft", "无法读取草稿"));
                }
              }}
            >
              {t("Previous draft", "上一份草稿")}
            </button>
          )}
          <h3>
            <FolderOpen />
            {t("Saved tours", "已有导览")} <small>{d.tours.length}</small>
          </h3>
          <div className="saved-list">
            {d.tours.map((x) => (
              <button
                className="saved"
                key={x.id + ":" + x.version}
                onClick={() => openRevision(x)}
              >
                <small>
                  {x.steps.length} {t("steps", "步")} <ChevronRight />
                </small>
                <br />
                {x.title}
              </button>
            ))}
          </div>
        </div>
        <div className="monitor" id="preview" tabIndex={-1}>
          <div className="frame">
            {current && (
              <Stage
                steps={preview}
                idx={cursor}
                lookup={lookup}
                zh={zh}
                onJump={(i) => (active ? stop(i) : previewAt(i))}
                running={running}
                elapsed={elapsed}
              />
            )}
            {active && (
              <div className="ruler">
                <div>
                  {tour.steps.map((clip, i) => (
                    <button
                      key={clip.id}
                      style={{ flexGrow: clip.seconds }}
                      aria-current={index === i}
                      onClick={() => stop(i)}
                    >
                      {i + 1} · {clip.seconds}s
                    </button>
                  ))}
                </div>
                <input
                  aria-label="Timeline position"
                  type="range"
                  min={0}
                  max={duration * 1000}
                  step={100}
                  value={tour.steps
                    .slice(0, index)
                    .reduce((n, x) => n + x.seconds * 1000, elapsed)}
                  onChange={(e) => {
                    let v = +e.target.value;
                    let i = 0;
                    while (
                      i + 1 < tour.steps.length &&
                      v >= tour.steps[i].seconds * 1000
                    ) {
                      v -= tour.steps[i++].seconds * 1000;
                    }
                    stop(i);
                    time(v);
                  }}
                />
              </div>
            )}
            {active && (
              <>
                <Mixer
                  tracks={tour.mixClips}
                  duration={duration}
                  zh={zh}
                  change={(tracks) => edit({ ...tour, mixClips: tracks })}
                />
                <Mix
                  tour={tour}
                  index={index}
                  running={running}
                  elapsed={elapsed}
                  zh={zh}
                  root={__PORTABLE__ ? "../audio/" : "/preview/audio/"}
                />
                <AudioTrack
                  file={zh ? active.audioZh : active.audioEn}
                  root={__PORTABLE__ ? "../audio/" : "/preview/audio/"}
                  gain={active.voiceGain}
                  running={running}
                  elapsed={elapsed}
                  zh={zh}
                />
                <AudioTrack
                  file={active.music}
                  root={__PORTABLE__ ? "../audio/" : "/preview/audio/"}
                  running={
                    running && elapsed >= (active.musicStart ?? 0) * 1000
                  }
                  elapsed={Math.max(
                    0,
                    elapsed - (active.musicStart ?? 0) * 1000,
                  )}
                  speed={1}
                  gain={active.musicGain ?? 0.2}
                  zh={zh}
                />
              </>
            )}
            <p className="subtitles">
              {current ? captionAt(current, elapsed, zh).text : ""}
            </p>
            {current && <Excerpt step={current} elapsed={elapsed} zh={zh} />}
            <div className="row transport">
              <button
                className="with-icon play playback"
                disabled={!current || (!!active && !!invalid)}
                onClick={() => play(!running)}
              >
                {running ? <Pause /> : <Play />}{" "}
                {running
                  ? t("Pause", "暂停")
                  : active
                    ? t("Preview draft", "预览草稿")
                    : t("Preview case", "预览案例")}
              </button>
              {active && (
                <Narrate
                  zh={zh}
                  text={(zh && active.zh) || active.text}
                  pause={() => play(false)}
                />
              )}
              {active ? (
                <>
                  <button
                    className="icon-btn prev"
                    {...hint(t("Previous step", "上一步"), "←")}
                    disabled={!index}
                    onClick={() => stop(index - 1)}
                  >
                    <SkipBack />
                  </button>
                  <button
                    className="icon-btn next"
                    {...hint(t("Next step", "下一步"), "→")}
                    disabled={index + 1 >= tour.steps.length}
                    onClick={() => stop(index + 1)}
                  >
                    <SkipForward />
                  </button>
                  <small>
                    {index + 1} / {tour.steps.length}
                  </small>
                </>
              ) : draftTime !== null ? (
                <button onClick={returnToDraft}>
                  <ArrowLeft /> {t("Back to draft", "返回草稿")}
                </button>
              ) : (
                <button
                  className="start-case"
                  onClick={() => navigate("library")}
                >
                  <Database />{" "}
                  {t("Choose evidence to start", "选取证据开始创作")}
                </button>
              )}
            </div>
          </div>
          {active && target && (
            <div className="inspector" id="script" tabIndex={-1}>
              <h3>
                <TextCursorInput />
                {t("Narration", "讲解文案")} <small>{key(target)}</small>
              </h3>
              <div className="row">
                <label>
                  <ZoomIn /> {t("Camera", "镜头")}{" "}
                  {Math.round((active.zoom || 1) * 100)}%
                  <input
                    type="range"
                    aria-label="Camera zoom"
                    min={0.8}
                    max={1.6}
                    step={0.05}
                    value={active.zoom || 1}
                    onChange={(e) => patch({ zoom: +e.target.value })}
                  />
                </label>
                <select
                  aria-label="Branch"
                  value={active.branch || ""}
                  onChange={(e) =>
                    patch({ branch: e.target.value || undefined })
                  }
                >
                  <option value="">{t("No branch", "无分支")}</option>
                  {tour.steps.map(
                    (x, i) =>
                      i !== index && (
                        <option value={x.id} key={x.id}>
                          {i + 1} · {x.text.slice(0, 28)}
                        </option>
                      ),
                  )}
                </select>
                {active.branch && (
                  <button
                    onClick={() =>
                      stop(
                        Math.max(
                          0,
                          tour.steps.findIndex((x) => x.id === active.branch),
                        ),
                      )
                    }
                  >
                    {t("Preview branch", "预览分支")}
                  </button>
                )}
              </div>
              <details>
                <summary>
                  <AudioLines /> {t("Audio tracks", "录音轨道")}
                </summary>
                <div className="mix">
                  <label>
                    {t("Background music", "背景音轨")}{" "}
                    <input
                      value={active.music || ""}
                      placeholder="music.mp3"
                      onChange={(e) =>
                        patch({
                          music: e.target.value || undefined,
                          musicStart: undefined,
                        })
                      }
                    />
                  </label>
                  {(["voiceGain", "musicGain"] as const).map((k) => {
                    const gain = active[k] ?? (k === "voiceGain" ? 1 : 0.2);
                    return (
                      <label key={k}>
                        {k === "voiceGain"
                          ? t("Voice", "旁白")
                          : t("Music", "背景")}{" "}
                        · {Math.round(gain * 100)}%
                        <input
                          type="range"
                          aria-label={k}
                          min={0}
                          max={1}
                          step={0.05}
                          value={gain}
                          onChange={(e) =>
                            patch({ [k]: Number(e.target.value) })
                          }
                        />
                      </label>
                    );
                  })}
                  {active.music && (
                    <label>
                      {t("Start at (s)", "开始秒数")}{" "}
                      <input
                        type="number"
                        min={0}
                        step={0.1}
                        max={active.seconds - 0.1}
                        value={active.musicStart ?? 0}
                        onChange={(e) => patch({ musicStart: +e.target.value })}
                      />
                    </label>
                  )}
                </div>
                {(["audioEn", "audioZh"] as const).map((k) => (
                  <label key={k}>
                    {k === "audioZh" ? "中文" : "English"}{" "}
                    <input
                      value={active[k] || ""}
                      placeholder="scene-1.mp3"
                      onChange={(e) =>
                        patch({ [k]: e.target.value || undefined })
                      }
                    />
                  </label>
                ))}
              </details>
              <div className="texts">
                {[false, true].map((c) => (
                  <label key={String(c)}>
                    {c ? "中文" : t("Primary text", "原文")}
                    <textarea
                      rows={4}
                      value={c ? active.zh || "" : active.text}
                      onChange={(e) =>
                        patch(
                          c ? { zh: e.target.value } : { text: e.target.value },
                        )
                      }
                    />
                  </label>
                ))}
              </div>
              {!__PORTABLE__ && d.offlineVoice && (
                <VoicePanel
                  key={JSON.stringify([active.id, active.text, active.zh])}
                  step={active}
                  zh={zh}
                  patch={patch}
                />
              )}
              {!__PORTABLE__ &&
                !d.demo &&
                target.kind === "pr" &&
                active.source &&
                target.evidence.some(
                  (e) => e.type === "change" && e.url === active.source,
                ) && (
                  <PatchPanel
                    key={active.id + active.source}
                    id={target.id}
                    source={active.source}
                    version={d.version}
                    zh={zh}
                    insert={(excerpt) =>
                      patch({
                        excerpt,
                        timedText: active.timedText?.map((c) => ({
                          ...c,
                          line: 0,
                        })),
                      })
                    }
                  />
                )}
              <CameraEditor
                tour={tour}
                index={index}
                elapsed={elapsed}
                edit={edit}
                patch={patch}
                seek={(ms) => {
                  play(false);
                  time(ms);
                }}
                zh={zh}
                notify={notify}
              />
              <Claims step={active} item={target} zh={zh} patch={patch} />
              <Subtitles
                step={active}
                patch={patch}
                elapsed={elapsed}
                zh={zh}
                seek={(ms) => {
                  play(false);
                  time(ms);
                }}
              />

              <div className="row">
                <label>
                  {t("Seconds", "秒")}{" "}
                  <input
                    aria-label="seconds"
                    type="number"
                    min={1}
                    max={600}
                    value={active.seconds}
                    onChange={(e) => patch({ seconds: +e.target.value })}
                  />
                </label>
                <select
                  aria-label="Required evidence"
                  value={active.expectation || ""}
                  onChange={(e) =>
                    patch({
                      expectation: (e.target.value ||
                        undefined) as Step["expectation"],
                    })
                  }
                >
                  <option value="">{t("No status claim", "无状态断言")}</option>
                  {expectations.map((v, i) => (
                    <option key={v} value={v}>
                      {zh
                        ? [
                            "已合并",
                            "直接关闭所选问题",
                            "所选检查成功",
                            "发布版本含此提交",
                          ][i]
                        : v}
                    </option>
                  ))}
                </select>
                <select
                  aria-label="Provenance"
                  value={active.provenance || "author"}
                  onChange={(e) =>
                    patch({ provenance: e.target.value as Step["provenance"] })
                  }
                >
                  {["author", "record", "analysis", "unknown"].map((v, i) => (
                    <option key={v} value={v}>
                      {zh
                        ? ["作者自述", "来源记录", "分析推断", "尚未核验"][i]
                        : v}
                    </option>
                  ))}
                </select>
                <select
                  aria-label="Scene"
                  value={typeof active.scene === "string" ? active.scene : ""}
                  onChange={(e) =>
                    patch({ scene: e.target.value || undefined })
                  }
                >
                  <option value="">{t("Automatic", "自动判断")}</option>
                  {scenes.map((v, k) => (
                    <option key={v} value={v}>
                      {zh ? ["记录", "问题", "修改", "验证", "结果"][k] : v}
                    </option>
                  ))}
                </select>
                <select
                  aria-label="Source"
                  value={
                    active.source === target.url ? "" : active.source || ""
                  }
                  onChange={(e) => patch({ source: e.target.value })}
                >
                  <option value="">{t("Primary record", "主要记录")}</option>
                  {[
                    ...target.issues.map((i) => ({
                      label: i.name,
                      url: i.url,
                    })),
                    ...target.evidence,
                  ]
                    .filter((v) => v.url && v.url !== target.url)
                    .map((e, j) => (
                      <option key={j} value={e.url}>
                        {e.label}
                      </option>
                    ))}
                </select>
                {(active.source || target.url) && (
                  <a
                    href={active.source || target.url}
                    rel="noreferrer"
                    target="_blank"
                  >
                    {t("Verify", "核验")} <ExternalLink />
                  </a>
                )}
              </div>
              <details>
                <summary>
                  <Paperclip /> {t("Additional evidence", "补充证据")} ·{" "}
                  {active.citations?.length || 0}
                </summary>
                {[
                  ...target.issues.map((e) => ({ url: e.url, label: e.name })),
                  ...target.evidence,
                ]
                  .filter(
                    (e) =>
                      e.url && e.url !== target.url && e.url !== active.source,
                  )
                  .map((e, i) => (
                    <button
                      key={i}
                      aria-pressed={active.citations?.includes(e.url) || false}
                      onClick={() =>
                        patch({
                          citations: active.citations?.includes(e.url)
                            ? active.citations.filter((c) => c !== e.url)
                            : [...(active.citations || []), e.url],
                        })
                      }
                    >
                      {e.label}
                    </button>
                  ))}
              </details>
            </div>
          )}
        </div>
        <div className="queue" id="sequence" tabIndex={-1}>
          <h3>
            <Clapperboard />
            {t("Timeline", "时间线")} <small>{clock(duration)}</small>
          </h3>
          <div className="clips">
            {!active && (
              <p>
                {t("Add a case or open a tour.", "添加案例或打开已有导览。")}
              </p>
            )}
            {tour.steps.map((s, i) => {
              const stage = cue(s, lookup(s.ref)!, zh);
              return (
                <button
                  draggable
                  key={s.id}
                  onDragStart={() => (drag.current = i)}
                  onDragEnd={() => (drag.current = -1)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault();
                    move(drag.current, i);
                  }}
                  aria-current={i === index}
                  onClick={() => stop(i)}
                >
                  <small className="clip-top">
                    <GripVertical />
                    {String(i + 1).padStart(2, "0")}{" "}
                    <stage.Icon color={stage.tone} />
                    {stage.title} <time>{s.seconds}s</time>
                  </small>
                  <span>{(zh && s.zh) || s.text}</span>
                  {s.branch ||
                  s.audioEn ||
                  s.audioZh ||
                  s.timedText?.length ||
                  s.excerpt ? (
                    <small className="clip-meta">
                      {s.branch && (
                        <span role="img" {...hint(t("Has a branch", "含分支"))}>
                          <GitBranch />
                        </span>
                      )}
                      {(s.audioEn || s.audioZh) && (
                        <span
                          role="img"
                          {...hint(t("Recorded narration", "已配音"))}
                        >
                          <Mic />
                        </span>
                      )}
                      {!!s.timedText?.length && (
                        <span
                          role="img"
                          {...hint(t("Timed subtitles", "分时字幕"))}
                        >
                          <Captions /> {s.timedText.length}
                        </span>
                      )}
                      {s.excerpt && (
                        <span
                          role="img"
                          {...hint(t("Code excerpt", "代码片段"))}
                        >
                          <CodeXml />
                        </span>
                      )}
                    </small>
                  ) : null}
                </button>
              );
            })}
          </div>
          {active && (
            <div className="row clip-tools">
              <button
                className="icon-btn"
                {...hint(t("Move up", "上移"))}
                disabled={index === 0}
                onClick={() => move(index, index - 1)}
              >
                <ArrowUp />
              </button>
              <button
                className="icon-btn"
                {...hint(t("Move down", "下移"))}
                disabled={index === tour.steps.length - 1}
                onClick={() => move(index, index + 1)}
              >
                <ArrowDown />
              </button>
              <button
                className="icon-btn"
                {...hint(t("Copy", "复制"))}
                onClick={() =>
                  edit(
                    {
                      ...tour,
                      steps: tour.steps.flatMap((s, i) =>
                        i === index
                          ? [s, { ...s, id: crypto.randomUUID() }]
                          : [s],
                      ),
                    },
                    index + 1,
                  )
                }
              >
                <Copy />
              </button>
              <button
                className="icon-btn danger"
                {...hint(t("Remove", "移除"))}
                onClick={() =>
                  edit({
                    ...tour,
                    steps: tour.steps
                      .filter((s) => s !== active)
                      .map((s) =>
                        s.branch === active.id
                          ? { ...s, branch: undefined }
                          : s,
                      ),
                  })
                }
              >
                <Trash2 />
              </button>
            </div>
          )}
          {!__PORTABLE__ && d.offlineVoice && active && (
            <BatchVoice
              tour={tour}
              zh={zh}
              apply={edit}
              pause={() => play(false)}
            />
          )}
          <div className="approve">
            {conflicts.length > 0 && (
              <p role="alert">
                {t(
                  "Unsupported claims — check step sources",
                  "证据不支持以下步骤，请检查来源",
                )}{" "}
                {conflicts.map((s) => tour.steps.indexOf(s) + 1).join(", ")}
              </p>
            )}
            {stale && (
              <p>
                {t(
                  "Evidence changed · recheck the original source.",
                  "来源已变化，请核实。",
                )}
              </p>
            )}
            {invalid && (
              <p role="alert">
                {t("Fix draft before export", "请修正草稿后导出")} ·{" "}
                {zh
                  ? (
                      {
                        "Invalid tour": "检查导览名称、版本与步骤",
                        "Invalid step or missing evidence":
                          "检查讲解正文、证据与时长（1–600 秒）",
                        "Broken branch": "分支目标不存在",
                        "Invalid clip timing, file or volume":
                          "请检查音轨文件名、时间和音量",
                        "Invalid subtitle timing or highlighted line":
                          "请检查字幕时间和代码行号",
                        "Invalid audio filename": "音频文件名无效",
                        "Invalid music start": "背景音乐起点需早于本步结束",
                      } as Record<string, string>
                    )[invalid] || invalid
                  : invalid}
              </p>
            )}
            <label>
              <input
                type="checkbox"
                checked={approval}
                onChange={(e) => approve(e.target.checked)}
              />{" "}
              {t(
                "I checked the text and sources for public release",
                "我已复核所有文案和引用，可用于公开发布",
              )}
            </label>
            <button
              disabled={!!conflicts.length || !approval || !active || !!invalid}
              className="play"
              onClick={publish}
            >
              <FileCheck2 /> {t("Export approved tours", "导出已审核导览")}
            </button>
          </div>
        </div>
      </div>
    </main>
  );
}
fetch(__PORTABLE__ ? "../data.json" : "/data.json", { cache: "no-cache" })
  .then((r) => {
    if (!r.ok) throw Error();
    return r.json();
  })
  .then((data) =>
    createRoot(document.querySelector("#root")!).render(
      <Studio
        data={__PORTABLE__ ? { ...data, localModel: undefined, ask: "" } : data}
      />,
    ),
  )
  .catch(() => {
    document.querySelector("#root")!.textContent =
      "Snapshot unavailable. Reload the site.";
  });
