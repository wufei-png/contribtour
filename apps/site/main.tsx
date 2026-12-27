import { ActivityIcon, ChartSymbols } from "./activity-icons.tsx";
import { atlasRoute } from "./legacy.ts";
import { EvidenceGraph, GraphDetail } from "./evidence-graph.tsx";
import { Portfolio, caseTitle } from "./portfolio.tsx";
import { highlights, portfolio, beatAt } from "../../packages/player/guide.ts";
import { PatchPanel } from "../../packages/player/patch-panel.tsx";
import { useFullscreen } from "./fullscreen.ts";
import { status, palette, kindName, stateName } from "./status.ts";
import { engineeringCase } from "../../packages/player/case.ts";
import { Claims } from "../../packages/player/inspector.tsx";
import { contributions } from "../../packages/core/attribution.ts";
import { hint, Hints } from "../../packages/player/controls.tsx";
import {
  Waypoints,
  Share2,
  Check,
  Languages,
  PanelsTopLeft,
  Play,
  RotateCcw,
  Pause,
  Minimize2,
  Maximize2,
  FileDown,
  ExternalLink,
  GitBranch,
  Undo2,
  SkipBack,
  SkipForward,
  FileSearch,
  MessageCircle,
  Search,
  Columns2,
  ArrowLeft,
  Send,
  Network as Graph,
  Orbit,
  ChartPie,
  Route,
  Users,
  Presentation,
  PanelTopClose,
  Rotate3D,
  BookOpen,
  Compass,
  BarChart3,
  X,
  ShieldCheck,
  SlidersHorizontal,
} from "lucide-react";
import { Brand } from "../../packages/player/brand.tsx";
import { overviewMix } from "../../packages/player/media.ts";
import { Research } from "./research.tsx";
import { report } from "../../packages/player/report.ts";
import { captionAt } from "../../packages/player/captions.ts";
import { Excerpt } from "../../packages/player/excerpt.tsx";
import { AudioTrack, Mix } from "../../packages/player/audio.tsx";
import { evidenceLine } from "../../packages/core/tools.ts";
import { Narrate } from "../../packages/player/speech.tsx";
import { tool, context, type Turn } from "../../packages/core/tools.ts";
import { History } from "./history.tsx";
import { Stage, clock, cue, chapter } from "../../packages/player/stage.tsx";
import { rank } from "../../packages/core/rank.ts";
import { Network, actorRoles } from "./relations.tsx";
import React, { useMemo, useState, useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import {
  stats,
  closedBy,
  matches,
  key,
  type Activity,
  type Tour,
  type Snapshot,
} from "../../packages/core/index.ts";
import { outdated, facts, timeline } from "../../packages/player/index.ts";
import { engines, render } from "./charts.js";
import "./style.css";
import "./portfolio.css";
import "./graph.css";
import "./cinema.css";
import "./motion.css";
import { useMarker, useViewSwitch, motionAllowed } from "./motion.ts";

const viewIcons = [Waypoints, Graph, Orbit, ChartPie, Route, Users];
const query = () => new URLSearchParams(location.hash.slice(1));
function App({ data: d, local }: { data: Snapshot; local: boolean }) {
  const screen = useFullscreen();
  const [device, useDevice] = useState(false);
  const native = (
    globalThis as { LanguageModel?: import("./device.ts").Device }
  ).LanguageModel;
  const [url, setUrl] = useState(query),
    [limit, more] = useState(150);
  useMarker(url, screen.full);
  const { pending, switchTo, transition } = useViewSwitch(url);
  const [running, play] = useState(false),
    [speed, rate] = useState(1),
    [elapsed, seek] = useState(0);
  const [panel, setPanel] = useState(""),
    [question, ask] = useState(""),
    [reply, respond] = useState(""),
    [scope, lock] = useState(true);
  const [nodes, selectNode] = useState(() => new Map<string, string>());
  const [pins, pin] = useState<string[]>([]);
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
  const { get, tours, legacy, cases, picks } = useMemo(() => {
    const by = new Map(all.map((i) => [i.id, i]));
    const get = (id: string) => by.get(id);
    const assigned = new Set(d.tours.flatMap((x) => x.steps.map((s) => s.ref)));
    const cases = new Map<string, Tour>();
    for (const tour of d.tours)
      for (const s of tour.steps) if (!cases.has(s.ref)) cases.set(s.ref, tour);
    function generated(x: Activity, version: number): Tour {
      let steps: Tour["steps"] | undefined;
      return {
        id: x.id,
        version,
        title: x.title,
        get steps() {
          return (steps ??= version === 2 ? engineeringCase(x) : facts(x));
        },
      };
    }
    const auto = all
      .filter((i) => !assigned.has(i.id))
      .map((x) => generated(x, x.url ? 2 : 1));
    for (const t of auto) cases.set(t.id, t);
    const tours: Tour[] = [
      ...d.tours,
      ...auto,
      ...auto
        .filter((t) => t.version === 2)
        .map((t) => generated(get(t.id)!, 1)),
    ];
    const seen = new Set<string>(),
      legacy: Tour[] = [];
    for (const tour of tours) {
      const repo = (get(tour.id) || get(tour.steps[0].ref))?.repo;
      if (repo && !seen.has(repo)) {
        legacy.push(tour);
        seen.add(repo);
      }
      if (legacy.length === 3) break;
    }
    const fixed = (d.profile?.featured ?? []).flatMap((f) =>
      all.filter((x) => x.kind === "pr" && key(x) === f.ref),
    );
    return {
      get,
      tours,
      legacy,
      cases,
      picks: [
        ...new Set([...fixed, ...highlights(all, d.tours, d.user)]),
      ].slice(0, 3),
    };
  }, [d]);
  const primary = picks.map((x) => cases.get(x.id)!);
  const { tour: overview, slides } = useMemo(
    () => portfolio(all, picks, d.user, zh),
    [d, picks, zh],
  );
  const previous: Tour = {
    id: "overview",
    mixClips: overviewMix(legacy),
    version: 1,
    title: t("Portfolio tour", "个人导览"),
    steps: legacy.flatMap((t) =>
      t.steps.map((s) => ({
        ...s,
        id: t.id + "-" + s.id,
        branch: s.branch ? t.id + "-" + s.branch : undefined,
      })),
    ),
  };
  const find = (id: string) =>
    [overview, previous, ...tours].find(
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
  const slide = doc === overview && step ? slides.get(step.id) : undefined;
  const reading = read("read") === "1" && !slide && read("view") === "path";
  const changed = !!(item && step && outdated(step, item));
  const view =
    Object.hasOwn(engines, read("view")) ||
    read("view") === "focus" ||
    read("view") === "path" ||
    (d.network && read("view") === "people")
      ? read("view")
      : "map";
  const records = read("view") === "records";
  const explore = read("view") === "explore";
  const home =
    !read("view") &&
    !read("tour") &&
    !read("item") &&
    !["q", "kind", "actor", "year", "day", "repo", "fix", "dense"].some(read);
  const [scrubVersion, resetClock] = useState(0);
  const [theater, focusMode] = useState(false);
  const complete =
    !!step && idx === doc.steps.length - 1 && elapsed >= step.seconds * 1000;
  function togglePlay() {
    if (running) {
      play(false);
      return;
    }
    if (
      view === "focus" ||
      current.id !== item?.id ||
      (slide && panel === "proof" && read("item"))
    ) {
      const selected = cases.get(current.id)!;
      jump(
        selected,
        selected.steps.findIndex((s) => s.ref === current.id),
        true,
      );
      return;
    }
    if (complete) {
      jump(doc, 0, true);
      return;
    }
    if (
      panel ||
      reading ||
      view !== "path" ||
      (!theater && matchMedia("(max-width:820px)").matches)
    ) {
      saved.current = null;
      setPanel("");
      pin([]);
      focusMode(true);
      change({ view: "path", item: "", read: "" });
      scrollToStart.current = true;
    }
    play(true);
  }
  const [turns, follow] = useState<Turn[]>([]);
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (screen.full || document.fullscreenElement) {
          void screen.toggle();
          return;
        }

        if (panel) resume();
        else if (theater) focusMode(false);
        else if (position.current > 0) history.back();
        return;
      }
      if (
        (e.target as HTMLElement).closest(
          "button,input,select,textarea,a,summary,[contenteditable]",
        ) ||
        e.ctrlKey ||
        e.metaKey ||
        e.altKey
      )
        return;
      if (!step || panel || home || records || explore || reading) return;
      if (e.key === " " && !changed) {
        e.preventDefault();
        if (!e.repeat) togglePlay();
      }
      if (e.key === "ArrowRight" && idx + 1 < doc.steps.length)
        jump(doc, idx + 1);
      if (e.key === "ArrowLeft" && idx > 0) jump(doc, idx - 1);
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [url, panel, running, complete, screen.full]);
  useEffect(() => {
    const pause = () => {
      if (document.hidden) play(false);
    };
    document.addEventListener("visibilitychange", pause);
    return () => document.removeEventListener("visibilitychange", pause);
  }, []);

  // Store only a position in browser history. Questions and transient selections
  // stay in memory and never enter a shared URL or serialized history state.
  const position = useRef(0);
  const saved = useRef<number | null>(null);
  function remember() {
    saved.current ??= position.current;
  }
  function resume() {
    if (saved.current !== null && saved.current < position.current) {
      history.go(saved.current - position.current);
    } else {
      setPanel("");
      play(false);
      pin([]);
      saved.current = null;
      change({ item: "" }, true);
    }
  }
  function goBack() {
    if (position.current > 0) {
      history.back();
      return;
    }
    play(false);
    focusMode(false);
    setPanel("");
    pin([]);
    trail([]);
    seek(0);
    saved.current = null;
    change(
      { ...clear, tour: "", version: "", step: "", view: "", read: "" },
      true,
    );
    window.scrollTo(0, 0);
  }
  const repo = read("repo"),
    q = read("q"),
    kind = read("kind"),
    actor = d.network ? read("actor") : "";
  const filtered = useMemo(
    () =>
      all.filter(
        (x) =>
          x.date.startsWith(read("year")) &&
          (!read("day") || x.date <= read("day")) &&
          (!repo || x.repo === repo) &&
          (!actor || x.actors.some((a) => a.name === actor)) &&
          (!kind || x.kind === kind || x.state === kind) &&
          (!read("fix") ||
            (x.kind === "pr" &&
              x.state === "MERGED" &&
              x.issues.some((s) => closedBy(x, s) && s.other))) &&
          matches(x, q),
      ),
    [all, q, repo, actor, kind, url],
  );
  const graphRows = pins.length
    ? filtered.filter((r) => pins.includes(r.id))
    : filtered;
  const selected = get(read("item")) || item!;
  const current =
    view !== "path" && !graphRows.includes(selected)
      ? (graphRows[0] ?? selected)
      : selected;
  const groups = new Map<string, Activity[]>();
  for (const r of filtered) {
    if (!groups.has(r.repo)) groups.set(r.repo, []);
    groups.get(r.repo)!.push(r);
  }
  const byDate = [...filtered].sort((a, b) => b.date.localeCompare(a.date));
  const largest = Math.max(1, ...[...groups.values()].map((r) => r.length));
  const overviewMap =
    view === "map" &&
    !repo &&
    groups.size > 1 &&
    !read("dense") &&
    !pins.length;
  const totals = stats(filtered);
  const reviews = filtered.filter((i) => i.kind === "review");
  const reviewPRs = new Set(reviews.map(key));
  const externalReviews = new Set(
    reviews
      .filter((i) =>
        i.actors.some((a) => a.role === "AUTHOR" && a.name !== d.user),
      )
      .map(key),
  );
  const labels = zh
    ? ["仓库", "PR", "已合并", "Issue", "评审", "关闭他人问题"]
    : ["Repos", "PRs", "Merged", "Issues", "Reviews", "Community fixes"];
  function change(obj: Record<string, string>, replace = false) {
    if (theater && obj.view != null && obj.view !== "path") focusMode(false);
    abort.current?.abort();
    if (reply === "…" || /^(Model download|模型下载) /.test(reply)) respond("");
    if (
      panel === "ask" &&
      Object.keys(obj).some((k) =>
        ["q", "kind", "actor", "year", "day", "repo", "fix"].includes(k),
      )
    ) {
      pin([]);
      cite([]);
      respond("");
      follow([]);
    }
    const p = new URLSearchParams(url);
    for (const [k, v] of Object.entries(obj)) v ? p.set(k, v) : p.delete(k);
    if (!replace) {
      if (
        (reading || records || home || explore) &&
        frames.current[position.current]
      )
        frames.current[position.current].scrollOffset = window.scrollY;
      frames.current.length = position.current + 1;
      position.current++;
    }
    history[replace ? "replaceState" : "pushState"](
      { ct: position.current },
      "",
      "#" + p.toString(),
    );
    setUrl(p);
  }
  // The chart and its evidence can resize above the filters. Keep the actual
  // control under the pointer, including on browsers without scroll anchoring.
  const anchor = useRef<{ el: HTMLElement; top: number } | null>(null);
  function filterBy(
    obj: Record<string, string>,
    replace = false,
    control?: HTMLElement,
  ) {
    const el =
      control ?? document.querySelector<HTMLElement>("main > .filters");
    if (el) {
      const top = el.getBoundingClientRect().top;
      if (top < innerHeight && top + el.offsetHeight > 0)
        anchor.current = { el, top };
    }
    change(obj, replace);
  }
  React.useLayoutEffect(() => {
    const previous = anchor.current;
    anchor.current = null;
    if (!previous) return;
    const restore = () => {
      if (!previous.el.isConnected) return;
      const delta = Math.round(
        previous.el.getBoundingClientRect().top - previous.top,
      );
      if (delta) window.scrollBy({ top: delta, behavior: "instant" });
    };
    restore();
    // WebKit can clamp scroll to the transient empty result's height while
    // finishing an input edit. Recheck once before the next paint.
    const frame = requestAnimationFrame(restore);
    return () => cancelAnimationFrame(frame);
  }, [url]);
  const clear = {
    dense: "",
    day: "",
    year: "",
    fix: "",
    item: "",
    actor: "",
    repo: "",
    q: "",
    kind: "",
  };
  const [stack, trail] = useState<
    { idx: number; elapsed: number; view: string }[]
  >([]);
  function capture() {
    return {
      scrollOffset: 0,
      elapsed,
      panel,
      saved: saved.current,
      theater,
      stack,
      pins,
      refs,
      scope,
      reply,
      turns,
      question,
      limit,
    };
  }
  const frames = useRef<ReturnType<typeof capture>[]>([]);
  React.useLayoutEffect(() => {
    frames.current[position.current] = capture();
  });
  const scrollToStart = useRef(false);
  React.useLayoutEffect(() => {
    if (!scrollToStart.current) return;
    scrollToStart.current = false;
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [url]);
  function openCase(record: Activity) {
    if (screen.full) void screen.toggle();
    const tour = cases.get(record.id)!;
    focusMode(false);
    jump(
      tour,
      tour.steps.findIndex((s) => s.ref === record.id),
      false,
      false,
      "read",
    );
    scrollToStart.current = true;
  }
  function jump(
    tour: Tour,
    i = 0,
    start = false,
    auto = false,
    target?: "read" | "stage",
  ) {
    pin([]);
    if (tour.id !== doc?.id || tour.version !== doc?.version) trail([]);

    saved.current = null;
    follow([]);
    ask("");
    cite([]);
    abort.current?.abort();
    respond("");
    setPanel("");
    seek(0);
    play(start);
    if (start && !auto) {
      focusMode(true);
      scrollToStart.current = true;
    }
    change(
      {
        item: "",
        read: target === "read" ? "1" : "",
        ...((start && !auto) || target ? { view: "path" } : {}),
        tour: tour.id,
        version: String(tour.version),
        step: tour.steps[i].id,
      },
      auto,
    );
  }
  function revealDetails() {
    const details = document.querySelector<HTMLElement>("article aside");
    details?.focus({ preventScroll: true });
    if (!details) return;
    const { top } = details.getBoundingClientRect();
    if (top < 0 || top > innerHeight - 150)
      details.scrollIntoView({
        block: "start",
        behavior: motionAllowed() ? "smooth" : "instant",
      });
  }
  function inspect(id: string, fromChart = false) {
    if (panel === "proof" && read("item") === id) return;
    const open = () => {
      remember();
      play(false);
      setPanel("proof");
      change({ item: id });
      if (!fromChart && !document.fullscreenElement)
        requestAnimationFrame(revealDetails);
    };
    transition("detail", open);
  }
  function pick(id: string) {
    if (get(id)) {
      if (panel === "proof" && read("item") === id) return;
      inspect(id, true);
    } else {
      transition("both", () => {
        play(false);
        change({
          repo: id === "author" ? "" : id,
          item: current?.repo === id ? current.id : "",
        });
      });
    }
  }
  const revealPanel = useRef(false);
  function show(name: string) {
    if (panel === name) {
      resume();
      return;
    }
    const open = () => {
      abort.current?.abort();
      cite([]);
      respond("");
      play(false);
      remember();
      change({});
      revealPanel.current = true;
      setPanel(name);
    };
    if (view !== "path" && window.matchMedia("(min-width:961px)").matches)
      transition("detail", open);
    else open();
  }
  React.useLayoutEffect(() => {
    if (!revealPanel.current) return;
    revealPanel.current = false;
    if (!panel || document.fullscreenElement) return;
    const aside = document.querySelector<HTMLElement>("article aside");
    if (!aside) return;
    aside.scrollTop = 0;
    const actions = document.querySelector<HTMLElement>("article .actions");
    if (
      !actions ||
      (view !== "path" && matchMedia("(min-width:961px)").matches)
    )
      return;
    const top = actions.getBoundingClientRect().top;
    if (top >= 0 && aside.getBoundingClientRect().top > innerHeight - 150) {
      actions.scrollIntoView({
        block: "start",
        behavior: motionAllowed() ? "smooth" : "instant",
      });
    }
  }, [panel]);
  React.useLayoutEffect(() => {
    document.body.dataset.user = d.user;
    document.documentElement.lang = zh ? "zh-CN" : "en";
  }, [zh]);
  useEffect(() => {
    history.replaceState({ ct: 0 }, "");
    function back(e: PopStateEvent) {
      const idx = e.state?.ct;
      const prev = frames.current[idx];
      position.current = prev ? idx : 0;
      saved.current = prev?.saved ?? null;
      abort.current?.abort();
      play(false);
      seek(prev?.elapsed ?? 0);
      focusMode(prev?.theater ?? false);
      trail(prev?.stack ?? []);
      pin(prev?.pins ?? []);
      cite(prev?.refs ?? []);
      lock(prev?.scope ?? true);
      follow(prev?.turns ?? []);
      ask(prev?.question ?? "");
      respond(prev?.reply === "…" ? "" : (prev?.reply ?? ""));
      more(prev?.limit ?? 150);
      setPanel(prev?.panel ?? "");
      setUrl(query());
      if (prev?.scrollOffset)
        requestAnimationFrame(() => window.scrollTo(0, prev.scrollOffset));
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
        if (idx + 1 < doc.steps.length) jump(doc, idx + 1, true, true);
        else {
          seek(step.seconds * 1000);
          play(false);
        }
      } else seek(e);
    }, 100);
    return () => clearInterval(timer);
  }, [running, step?.id, speed, url, scrubVersion]);
  // A return to the same filtered scene restores its viewport, never another scope's.
  const cameras = useRef(new Map<string, object>());
  // Equivalent filters should keep the same canvas and camera. The selected
  // record is updated independently, including when the selection is off-sample.
  const sceneKey = useMemo(
    () =>
      JSON.stringify([
        view,
        repo,
        overviewMap,
        read("dense"),
        graphRows.map((r) => r.id),
      ]),
    [view, repo, overviewMap, url, filtered, pins],
  );
  const [generation, rebuild] = useState(0);
  const chartProof =
    panel === "proof" &&
    !!read("item") &&
    ["map", "sun", "people", "space"].includes(view);
  React.useLayoutEffect(() => {
    if (chartProof) {
      const article = document.querySelector("article.record-focus");
      article?.scrollTo(0, 0);
      article?.querySelector("aside")?.scrollTo(0, 0);
    }
  }, [chartProof, current?.id]);
  const renderer = useRef<ReturnType<typeof render> | null>(null);
  const mounted = !home && !records && !explore && !reading;
  // Renderer callbacks outlive the route that created them.
  const onPick = React.useEffectEvent(pick);
  const syncSelection = React.useEffectEvent(() => {
    if (renderer.current?.select(current?.id || "") === false)
      rebuild((n) => n + 1);
  });
  React.useLayoutEffect(() => {
    const target = mount.current;
    if (!target) return;
    let closed = false;
    fail(false);
    target.replaceChildren();
    target.removeAttribute("aria-busy");
    const spin = document.querySelector<HTMLButtonElement>("#spin")!;
    spin.hidden = true;
    const visible = pins.length
      ? new Map(
          [...groups]
            .map(
              ([name, rows]) =>
                [name, rows.filter((r) => pins.includes(r.id))] as const,
            )
            .filter(([, rows]) => rows.length),
        )
      : groups;
    if (
      !visible.size ||
      view === "path" ||
      view === "people" ||
      view === "focus"
    )
      return;
    const focus = repo || (visible.size === 1 ? [...visible.keys()][0] : "");
    const entries = [...visible].sort((a, b) => b[1].length - a[1].length);
    // Keep scene geometry stable when inspecting a different record.
    function sample<T>(list: T[], limit: number, match: (entry: T) => boolean) {
      const slice = list.slice(0, limit);
      if (list.length > limit && !slice.some(match)) {
        const wanted = list.find(match);
        if (wanted) slice[limit - 1] = wanted;
      }
      return slice;
    }
    const cap = read("dense") ? 80 : 36,
      repoLimit = read("dense") ? 24 : 12;
    let left = cap;
    const aggregate = overviewMap;
    const graph =
      view === "sun"
        ? entries
        : sample(entries, repoLimit, ([name]) => name === current?.repo).map(
            ([name, rows], i) => {
              const limit = focus
                ? cap
                : Math.min(
                    15,
                    Math.max(
                      1,
                      Math.floor(
                        left / (Math.min(entries.length, repoLimit) - i),
                      ),
                    ),
                  );
              const members = sample(rows, limit, (x) => x.id === current?.id);
              left -= members.length;
              return [
                name,
                aggregate
                  ? rows
                  : members.map((x) => ({
                      ...x,
                      targets: x.issues
                        .filter((e) => e.direct)
                        .map((e) => all.find((a) => key(a) === e.name)?.id)
                        .filter(Boolean),
                    })),
              ];
            },
          );
    target.setAttribute("aria-busy", "true");
    engines[view]
      .load()
      .then(() => {
        if (closed) return;
        target.removeAttribute("aria-busy");
        const camera = cameras.current.get(sceneKey) ?? {};
        cameras.current.set(sceneKey, camera);
        if (cameras.current.size > 16)
          cameras.current.delete(cameras.current.keys().next().value!);
        renderer.current = render(
          view,
          target,
          graph,
          focus,
          current?.id || "",
          onPick,
          aggregate,
          camera,
        );
        syncSelection();
      })
      .catch(() => {
        if (!closed) {
          target.removeAttribute("aria-busy");
          fail(true);
        }
      });
    return () => {
      closed = true;
      renderer.current?.dispose();
      renderer.current = null;
      const tip = document.querySelector<HTMLElement>("#tip");
      if (tip) tip.hidden = true;
      target.replaceChildren();
    };
  }, [sceneKey, mounted, zh, generation]);
  useEffect(() => {
    syncSelection();
  }, [current?.id]);
  function download() {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob([report(doc, get, zh, d.at)], { type: "text/markdown" }),
    );
    a.download = "tour.md";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  async function submit(research?: string[], agent = false) {
    pin([]);
    abort.current?.abort();
    cite([]);
    const controller = new AbortController();
    abort.current = controller;
    const allowed = scope ? [current] : filtered;
    const rows = research
      ? allowed.filter((r) => research.includes(r.id))
      : allowed;
    if (
      research &&
      (!rows.length || rows.length !== research.length || rows.length > 5)
    )
      return;
    const history = research ? [] : context(turns, rows);
    const resultLocal = tool(question, rows, zh);
    if (resultLocal) {
      respond(resultLocal.answer);
      cite(resultLocal.ids);
      if (resultLocal.action === "compare") setPanel("compare");
      return;
    }
    const local = rows.filter((i) => matches(i, question));
    if (!d.ask && !device) {
      cite(local.slice(0, 5).map((x) => x.id));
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
      const input = {
        agent,
        question,
        history,
        ids: [
          ...new Set([
            ...history.flatMap((h) => h.ids),
            ...rank(rows, question).map((x) => x.id),
          ]),
        ].slice(0, 80),
        version: d.version,
      };
      const signal = AbortSignal.any([
        controller.signal,
        AbortSignal.timeout(research ? 30000 : device ? 300000 : 50000),
      ]);
      const res = device
        ? await (
            await import("./device.ts")
          ).deviceAnswer(native!, d, input, signal, (n) =>
            respond(t("Model download", "模型下载") + " " + n + "%"),
          )
        : await fetch(d.ask, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(input),
            signal,
          });
      const result = await res.json();
      if (
        !res.ok ||
        !Array.isArray(result.ids) ||
        !result.ids.every((id: string) => rows.some((r) => r.id === id))
      )
        throw Error();
      if (controller.signal.aborted) return;
      respond(
        (result.fallback || result.calculated
          ? t("Local lookup", "本地查询")
          : t(
              "Model interpretation · verify against these records",
              "模型解读 · 请对照以下原始记录",
            )) +
          "\n" +
          (Array.isArray(result.trace) && result.trace.length
            ? result.trace.join(" → ") + "\n"
            : "") +
          result.answer +
          (result.fallback || result.calculated
            ? ""
            : "\n\n" +
              result.ids
                .map(
                  (id: string, i: number) =>
                    "[" + (i + 1) + "] " + evidenceLine(get(id)!, zh),
                )
                .join("\n")),
      );
      follow([...history, { ids: result.ids, question }].slice(-3));
      ask("");
      cite(result.ids);
      if (result.action === "focus" && result.ids[0])
        change({ item: result.ids[0] });
      if (result.action === "compare") setPanel("compare");
    } catch {
      if (!controller.signal.aborted)
        respond(
          device
            ? t(
                "On-device answer unavailable. Turn off on-device AI to return to the previous mode.",
                "浏览器本地回答不可用，关闭本地 AI 可返回原模式。",
              )
            : t("Offline · see evidence below", "服务不可用，请查看下方证据"),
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
        <button onClick={goBack}>
          <ArrowLeft />
          {t("Back", "返回")}
        </button>
        <button onClick={() => jump(primary[0])}>
          {t("Open latest portfolio", "查看最新作品集")}
        </button>
      </main>
    );
  const feature =
    item.kind === "pr" && d.profile?.featured.find((f) => f.ref === key(item));
  const node = nodes.get(current.id) ?? "center";
  const scene = cue(step, item, zh);
  const beat = slide?.rows[beatAt(elapsed, step.seconds, slide.rows.length)];
  const summary = view !== "focus" && slide?.summary && !read("item");
  const caption =
    beat?.note ??
    (beat
      ? beat.label + " · " + beat.value
      : captionAt(step, elapsed, zh).text);
  const hasVoice = zh ? step.audioZh : step.audioEn;

  function navigate(dest: "home" | "map" | "records" | "explore") {
    play(false);
    focusMode(false);
    saved.current = null;
    setPanel("");
    pin([]);
    if (dest === "home") {
      trail([]);
      seek(0);
      change({ ...clear, view: "", tour: "", version: "", step: "", read: "" });
    } else change({ view: dest === "map" ? "focus" : dest, read: "" });
    window.scrollTo(0, 0);
  }
  const shownStates = new Set(graphRows.map((r) => r.state));
  const recordLegend =
    view === "sun" && new Set(graphRows.map((r) => r.repo)).size === 1;
  const badge = (r: Activity, withNumber = true) => (
    <small
      title={kindName(r.kind, zh)}
      className={r.state}
      style={{ "--state": status(r.state)[0] } as React.CSSProperties}
    >
      <ActivityIcon item={r} label={kindName(r.kind, zh)} />{" "}
      {withNumber && "#" + r.number + " · "}
      {stateName(r.state, zh)}
    </small>
  );
  const watching = view === "path" && !reading;
  const sound = hasVoice
    ? t("Voice", "配音")
    : step.music || doc.mixClips?.length
      ? t("Music", "配乐")
      : t("Silent", "无声");
  const slider = (
    <input
      className="scrub"
      aria-label={t("Seek step", "调整进度")}
      type="range"
      min={0}
      max={step.seconds * 1000}
      step="100"
      value={Math.round(elapsed / 100) * 100}
      onChange={(e) => {
        seek(+e.target.value);
        resetClock((n) => n + 1);
      }}
    />
  );
  const narration = (
    <p key={step.id} className="caption">
      {changed
        ? t(
            "Historical text · evidence changed. Review before continuing.",
            "历史讲解 · 证据已变化，需复核。",
          )
        : step.generated?.slot === "record" &&
            (reading || view !== "path") &&
            !running
          ? t(
              "Recorded on " +
                item.date +
                " · " +
                item.evidence.length +
                " evidence links",
              item.date + " · 已采集 " + item.evidence.length + " 条证据",
            )
          : caption}
    </p>
  );
  const transport = (
    <div className="controls transport">
      <button
        className="icon-btn"
        {...hint(t("Previous step", "上一步"), "←")}
        disabled={!idx}
        onClick={() => jump(doc, idx - 1)}
      >
        <SkipBack />
      </button>
      <button
        disabled={changed && current.id === item.id}
        className="play with-icon playback"
        {...hint(
          running
            ? t("Pause", "暂停")
            : complete
              ? t("Replay tour", "重播导览")
              : t("Play", "播放"),
        )}
        data-hint={t("Shortcut · Space", "快捷键 · 空格")}
        onClick={togglePlay}
      >
        {running ? <Pause /> : complete ? <RotateCcw /> : <Play />}
        {running
          ? t("Pause", "暂停")
          : complete
            ? t("Replay", "重播")
            : t("Play", "播放")}
      </button>
      <button
        className="icon-btn"
        {...hint(t("Next step", "下一步"), "→")}
        disabled={idx === doc.steps.length - 1}
        onClick={() => jump(doc, idx + 1)}
      >
        <SkipForward />
      </button>
      {watching && (
        <>
          <small className="film-clock">
            <span>{t("Chapter", "本章")} </span>
            {clock(elapsed / 1000)} / {clock(step.seconds)}
          </small>
          {slider}
          <small className="total-clock">
            {t("Total", "全程")}{" "}
            {clock(
              doc.steps.slice(0, idx).reduce((sum, s) => sum + s.seconds, 0) +
                elapsed / 1000,
            )}{" "}
            / {clock(doc.steps.reduce((sum, s) => sum + s.seconds, 0))}
          </small>
          <small className="sound-mode">{sound}</small>
        </>
      )}
      {!changed && (
        <Narrate
          zh={zh}
          rate={speed}
          pause={() => play(false)}
          text={(zh && step.zh) || step.text}
        />
      )}
      <select
        {...hint(t("Speed", "播放速度"))}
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
  );
  return (
    <main
      className={
        theater
          ? "theater"
          : home
            ? "overview"
            : records || explore
              ? "records"
              : reading
                ? "reader"
                : "workspace"
      }
    >
      <Hints />
      {view === "sun" && <ChartSymbols />}
      <header>
        {!d.profile && <Brand />}
        <nav
          className="site-nav"
          aria-label={t("Portfolio navigation", "作品集导航")}
        >
          <button
            aria-current={home || reading ? "page" : undefined}
            onClick={() => navigate("home")}
          >
            {t("Portfolio", "作品集")}
          </button>
          <button
            aria-current={records ? "page" : undefined}
            onClick={() => navigate("records")}
          >
            {t("All records", "全部记录")}
          </button>
          <button
            aria-current={
              !records && !home && view !== "path" ? "page" : undefined
            }
            onClick={() => navigate("explore")}
          >
            {t("Explore", "探索")}
          </button>
        </nav>
        {!home && !d.profile && (
          <span className="owner">
            @{d.user} {d.demo ? t("Fictional demo", "合成数据演示") : ""}
          </span>
        )}
        <button
          className="icon-btn"
          {...hint(
            copied
              ? t("Link copied", "已复制链接")
              : t("Share this view", "分享当前视图"),
          )}
          onClick={() => {
            if (!navigator.clipboard) {
              prompt("URL", location.href);
              return;
            }
            navigator.clipboard
              .writeText(location.href)
              .then(() => {
                copy(true);
                setTimeout(() => copy(false), 1800);
              })
              .catch(() => prompt("URL", location.href));
          }}
        >
          {copied ? <Check /> : <Share2 />}
        </button>
        <button
          className="icon-btn"
          {...hint(zh ? "Switch to English" : "切换至中文")}
          onClick={() => change({ lang: zh ? "en" : "zh" })}
        >
          <Languages />
        </button>
        {!d.profile && (
          <a
            className="icon-btn"
            {...hint(t("GitHub repository", "GitHub 仓库"))}
            href="https://github.com/wufei-png/contribtour"
          >
            <img
              className="mark"
              alt=""
              src={
                new URL("../../packages/player/github.svg", import.meta.url)
                  .href
              }
            />
          </a>
        )}
      </header>
      {home && (
        <Portfolio
          data={d}
          picks={picks}
          cases={cases}
          overview={overview}
          zh={zh}
          onPlay={() => jump(overview, 0, true)}
          onOpen={openCase}
          onList={() => navigate("records")}
        />
      )}
      {((position.current > 0 && !home) ||
        theater ||
        read("tour") ||
        read("item") ||
        repo ||
        q ||
        kind ||
        actor ||
        read("year") ||
        read("day") ||
        read("fix") ||
        read("dense") ||
        read("view")) && (
        <nav className="return-bar">
          <button
            className="back-nav with-icon"
            onClick={goBack}
            aria-label={
              position.current
                ? t("Back", "返回上一步")
                : t("Portfolio home", "作品集首页")
            }
          >
            <ArrowLeft />
            {position.current ? t("Back", "返回") : t("Home", "首页")}
          </button>
          <span>
            {panel === "proof"
              ? t("Record details", "贡献详情")
              : panel === "ask"
                ? t("Ask", "问答")
                : panel === "compare"
                  ? t("Compare", "对比")
                  : theater
                    ? caseTitle(doc, zh)
                    : reading
                      ? t("Case", "案例")
                      : records
                        ? t("All records", "全部记录")
                        : repo || q || t("Explore", "贡献探索")}
          </span>
          {position.current > 0 && (
            <small>
              {/Mac/.test(navigator.platform) ? "⌘ [" : "Alt + ←"} ·{" "}
              {t("Back", "上一步")}
            </small>
          )}
        </nav>
      )}
      {!home && !records && !explore && (
        <section
          className={
            reading
              ? "story-view reading"
              : view === "path"
                ? "story-view cinema"
                : view === "focus"
                  ? "atlas local-graph"
                  : "atlas"
          }
        >
          <article
            className={
              chartProof ||
              (panel === "proof" && current.id !== item.id && view !== "focus")
                ? "record-focus"
                : ""
            }
          >
            {reading ? (
              <div className="case-reader" key={doc.id}>
                <div className="reader-meta">
                  {item.url ? (
                    <a href={item.url}>{key(item)} ↗</a>
                  ) : (
                    <span>
                      {item.repo} #{item.number}
                    </span>
                  )}
                  <time>{item.date}</time>
                </div>
                <h2>
                  {feature
                    ? (zh && feature.zh) || feature.title
                    : caseTitle(doc, zh)}
                </h2>
                {feature && (
                  <p className="abstract">
                    {(zh && feature.summaryZh) || feature.summary}
                  </p>
                )}
                <div className="reader-tools">
                  {badge(item)}
                  <button
                    className="play with-icon"
                    disabled={changed}
                    onClick={togglePlay}
                  >
                    <Play />
                    {t("Play", "播放")}
                  </button>
                  <button className="with-icon" onClick={() => navigate("map")}>
                    <Waypoints />
                    {t("Evidence map", "工程图")}
                  </button>
                  <button
                    className="icon-btn"
                    {...hint(t("Download Markdown", "下载 Markdown"))}
                    onClick={download}
                  >
                    <FileDown />
                  </button>
                </div>
                {doc.steps.map((s, i) => {
                  const row = get(s.ref);
                  if (!row) return null;
                  const stale = outdated(s, row);
                  return (
                    <div
                      className="chapter-line"
                      key={s.id}
                      id={"chapter-" + i}
                    >
                      <button
                        disabled={stale}
                        onClick={() => {
                          jump(doc, i, false, false, "stage");
                          window.scrollTo(0, 0);
                        }}
                      >
                        <b>
                          <i>{String(i + 1).padStart(2, "0")}</i>
                          {chapter(s, row, zh)}
                        </b>
                        <span>
                          {stale
                            ? t(
                                "Evidence changed · review required",
                                "证据已变化，需复核",
                              )
                            : (zh && s.zh) || s.text}
                        </span>
                      </button>
                      {s.source && (
                        <a
                          href={s.source}
                          target="_blank"
                          rel="noreferrer"
                          aria-label={
                            t("Source for ", "原始证据 · ") +
                            chapter(s, row, zh)
                          }
                        >
                          {t("Source", "原文")} <ExternalLink />
                        </a>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : view === "focus" ? (
              graphRows.length > 0 &&
              !panel && (
                <GraphDetail
                  focus={node}
                  item={current}
                  zh={zh}
                  disabled={changed && current.id === item.id}
                  onPlay={togglePlay}
                  onRead={() => openCase(current)}
                />
              )
            ) : (
              <>
                <div className="row">
                  {slide?.summary ? <small>@{d.user}</small> : badge(item)}{" "}
                  {theater && (
                    <button
                      className="icon-btn"
                      {...hint(zh ? "Switch to English" : "切换至中文")}
                      onClick={() => change({ lang: zh ? "en" : "zh" }, true)}
                    >
                      <Languages />
                    </button>
                  )}
                  <button
                    className="icon-btn"
                    {...hint(
                      theater
                        ? t("Exit presentation", "退出演示")
                        : t("Present", "演示"),
                      theater ? "Esc" : undefined,
                    )}
                    onClick={() => {
                      focusMode(!theater);
                      if (!theater) {
                        change({ view: "path", read: "" });
                        window.scrollTo(0, 0);
                      }
                    }}
                  >
                    {theater ? <PanelTopClose /> : <Presentation />}
                  </button>{" "}
                  <button
                    className="icon-btn"
                    {...hint(
                      t("Download Markdown outline", "下载 Markdown 提纲"),
                    )}
                    onClick={download}
                  >
                    <FileDown />
                  </button>
                </div>
                {!(
                  view === "path" &&
                  !reading &&
                  step.generated?.slot === "record"
                ) && (
                  <h2 hidden={watching}>
                    {slide
                      ? slide.summary
                        ? slide.title
                        : item.repo + " #" + item.number
                      : doc.id === "overview"
                        ? item.title
                        : caseTitle(doc, zh)}
                  </h2>
                )}
                <small className="repository">{item.repo}</small>
                {!watching && (
                  <div className="row shot-clock">
                    <small>
                      <b className="phase">
                        {view === "path" ? (
                          zh ? null : (
                            "Chapter"
                          )
                        ) : (
                          <>
                            <scene.Icon /> {scene.title}
                          </>
                        )}
                      </b>{" "}
                      {zh
                        ? `第 ${idx + 1} 章，共 ${doc.steps.length} 章`
                        : `${idx + 1} of ${doc.steps.length}`}
                    </small>
                    <small>
                      {sound} · {clock(elapsed / 1000)} / {clock(step.seconds)}
                    </small>
                  </div>
                )}
                {!changed && (
                  <>
                    <Mix
                      tour={doc}
                      index={idx}
                      running={running}
                      elapsed={elapsed}
                      speed={speed}
                      zh={zh}
                      root="./audio/"
                    />
                    <AudioTrack
                      file={zh ? step.audioZh : step.audioEn}
                      root="./audio/"
                      gain={step.voiceGain}
                      running={running}
                      elapsed={elapsed}
                      speed={speed}
                      zh={zh}
                    />
                    <AudioTrack
                      file={step.music}
                      root="./audio/"
                      running={
                        running && elapsed >= (step.musicStart ?? 0) * 1000
                      }
                      elapsed={Math.max(
                        0,
                        elapsed - (step.musicStart ?? 0) * 1000,
                      )}
                      speed={speed}
                      gain={step.musicGain ?? 0.2}
                      zh={zh}
                    />
                  </>
                )}
                <progress
                  hidden={watching}
                  value={elapsed}
                  max={step.seconds * 1000}
                />
                {!watching && (
                  <>
                    {slider}
                    {narration}
                  </>
                )}
                {!changed &&
                  local &&
                  !d.demo &&
                  item.kind === "pr" &&
                  step.source &&
                  item.evidence.some(
                    (e) => e.url === step.source && e.type === "change",
                  ) && (
                    <PatchPanel
                      key={step.id + step.source}
                      id={item.id}
                      version={d.version}
                      zh={zh}
                      source={step.source}
                      pause={() => play(false)}
                    />
                  )}
                <Claims step={step} item={item} zh={zh} stale={changed} />
                {!changed && <Excerpt step={step} elapsed={elapsed} zh={zh} />}
                {changed && (
                  <details>
                    <summary>{t("Historical text", "查看旧稿")}</summary>
                    {step.text}
                  </details>
                )}
                {!watching && step.source && (
                  <a rel="noreferrer" target="_blank" href={step.source}>
                    {t("Source", "原始证据")} <ExternalLink />
                  </a>
                )}
                {step.provenance && (
                  <small>
                    {!watching && " · "}
                    {zh
                      ? {
                          author: "作者自述",
                          analysis: "分析推断",
                          record: "来源记录",
                          unknown: "尚未核验",
                        }[step.provenance]
                      : step.provenance}
                  </small>
                )}
                {step.citations?.map((href, i) => (
                  <a key={href} target="_blank" rel="noreferrer" href={href}>
                    {" "}
                    [{i + 1}] <ExternalLink />{" "}
                  </a>
                ))}
                {slide && !slide.summary && (
                  <button onClick={() => openCase(item)}>
                    <BookOpen /> {t("Read full case", "深入案例")}
                  </button>
                )}
                {!panel && (
                  <div className="row branch-actions">
                    {step.branch && stack.length < 8 && (
                      <button
                        onClick={() => {
                          const i = doc.steps.findIndex(
                            (x) => x.id === step.branch,
                          );
                          if (i < 0) return;
                          jump(doc, i);
                          trail([...stack, { idx, elapsed, view }]);
                        }}
                      >
                        <GitBranch /> {t("Explore branch", "探索分支")}
                      </button>
                    )}
                    {stack.length > 0 && (
                      <button
                        onClick={() => {
                          const point = stack.at(-1)!;
                          play(false);
                          seek(point.elapsed);
                          resetClock((n) => n + 1);
                          change({
                            step: doc.steps[point.idx].id,
                            view: point.view,
                          });
                          trail(stack.slice(0, -1));
                        }}
                      >
                        <Undo2 /> {t("Return to step", "返回步骤")}
                      </button>
                    )}
                  </div>
                )}
                {(reading || view !== "path") && doc.steps.length > 1 && (
                  <label className="chapter-picker">
                    {t("Chapters", "章节目录")}
                    <select
                      aria-label={t("Chapters", "章节目录")}
                      value={idx}
                      onChange={(e) => jump(doc, Number(e.target.value))}
                    >
                      {doc.steps.map((s, i) => {
                        const r = get(s.ref)!;
                        return (
                          <option key={s.id} value={i}>
                            {doc === overview
                              ? slides.get(s.id)?.title
                              : chapter(s, r, zh) +
                                " · " +
                                r.repo.split("/").at(-1) +
                                " #" +
                                r.number}
                          </option>
                        );
                      })}
                    </select>
                  </label>
                )}
                {!watching && transport}
              </>
            )}
            {(view !== "focus" || !!graphRows.length) && (
              <div className="row actions">
                <button
                  className="with-icon"
                  aria-pressed={panel === "proof"}
                  onClick={() => show("proof")}
                >
                  {" "}
                  <FileSearch />
                  {t("Evidence", "核验")}
                </button>
                <button
                  className="with-icon"
                  aria-pressed={panel === "ask"}
                  onClick={() => {
                    if (summary) lock(false);
                    show("ask");
                  }}
                >
                  {" "}
                  {device || d.ask ? <MessageCircle /> : <Search />}
                  {device || d.ask
                    ? t("Ask AI", "AI 问答")
                    : t("Search", "搜索")}
                </button>
                <button
                  className="with-icon"
                  aria-pressed={panel === "compare"}
                  onClick={() => show("compare")}
                >
                  {" "}
                  <Columns2 />
                  {t("Compare", "对比")}
                </button>
              </div>
            )}
            {panel && (view !== "focus" || !!graphRows.length) && (
              <aside tabIndex={-1}>
                {(chartProof ||
                  view === "focus" ||
                  panel !== "proof" ||
                  current.id === item.id ||
                  saved.current !== position.current - 1) && (
                  <button onClick={resume}>
                    <ArrowLeft />{" "}
                    {reading
                      ? t("Back to case", "返回案例")
                      : view === "focus"
                        ? t("Back to graph", "返回图谱")
                        : t("Back to tour", "返回讲解")}
                  </button>
                )}
                {panel === "proof" && summary && (
                  <>
                    <h3>
                      {beat?.label} · {beat?.value}
                    </h3>
                    <p>
                      {t("Snapshot records", "快照记录")} · {d.version}
                    </p>
                    {(beat?.ids?.map(get) ?? all).map(
                      (x) =>
                        x && (
                          <button
                            className="compareRow"
                            key={x.id}
                            onClick={() => inspect(x.id)}
                          >
                            {key(x)} · {stateName(x.state, zh)}
                            <span>{x.title}</span>
                          </button>
                        ),
                    )}
                  </>
                )}
                {panel === "proof" && !summary && (
                  <div className="selected-record">
                    <strong>{key(current)}</strong>
                    <button
                      className="play with-icon"
                      onClick={togglePlay}
                      disabled={changed && current.id === item.id}
                    >
                      <Play />
                      {t("Play this case", "播放此案例")}
                    </button>
                  </div>
                )}
                {panel === "ask" && (
                  <>
                    <p>
                      {device
                        ? t(
                            "On-device answer · no server fallback",
                            "浏览器本地回答 · 不转发服务器",
                          )
                        : d.ask
                          ? t("Sent to a model service", "将发往模型服务")
                          : t(
                              "Keyword search · AI off",
                              "关键词检索 · AI 已关闭",
                            )}
                    </p>
                    {native?.create && (
                      <label>
                        <input
                          type="checkbox"
                          checked={device}
                          onChange={() => {
                            abort.current?.abort();
                            cite([]);
                            respond("");
                            follow([]);
                            pin([]);
                            useDevice(!device);
                          }}
                        />
                        {t(
                          "Use on-device AI · submitting may download a large model",
                          "使用浏览器本地 AI · 提问时可能下载大型模型",
                        )}
                      </label>
                    )}
                    {!device && d.localModel && (
                      <small>
                        {d.localModel.model} · {d.localModel.effort}
                      </small>
                    )}
                    <label>
                      <input
                        type="checkbox"
                        checked={scope}
                        onChange={() => {
                          abort.current?.abort();
                          cite([]);
                          respond("");
                          follow([]);
                          pin([]);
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
                      <button
                        className="icon-btn"
                        {...hint(t("Send question", "发送问题"))}
                      >
                        <Send />
                      </button>
                    </form>
                    <Research
                      network={d.network}
                      key={JSON.stringify([
                        scope,
                        current.id,
                        url.toString(),
                        d.version,
                      ])}
                      rows={scope ? [current] : filtered}
                      seedId={
                        scope || filtered.includes(current)
                          ? current.id
                          : filtered[0]?.id || ""
                      }
                      zh={zh}
                      question={question}
                      ask={
                        device || d.ask
                          ? (ids, agent) => submit(ids, agent)
                          : undefined
                      }
                      compare={(ids) => {
                        abort.current?.abort();
                        respond("");
                        cite(ids);
                        setPanel("compare");
                      }}
                    />
                    <small>/stats · /compare · /evidence #123 · /facts</small>
                    {(d.ask || device) && (
                      <button
                        type="button"
                        onClick={() =>
                          ask(
                            t(
                              "/verify Merged? | Released?",
                              "/verify 已合并？ | 已发布？",
                            ),
                          )
                        }
                      >
                        {t("Check claims", "逐项核验")}
                      </button>
                    )}
                    {context(turns, scope ? [current] : filtered).map(
                      (x, i) => (
                        <p key={i}>
                          <small>{x.question}</small>
                        </p>
                      ),
                    )}
                    {!!turns.length && (
                      <button
                        onClick={() => {
                          follow([]);
                          cite([]);
                          respond("");
                        }}
                      >
                        {t("Clear context", "清除上下文")}
                      </button>
                    )}
                    <p aria-live="polite">{reply}</p>
                    {(reply === "…" ||
                      /^(Model download|模型下载) /.test(reply)) && (
                      <button
                        onClick={() => {
                          abort.current?.abort();
                          respond("");
                        }}
                      >
                        {t("Cancel", "取消")}
                      </button>
                    )}
                    {!!refs.length && (
                      <button
                        onClick={() => {
                          pin(refs);
                          change({ view: "map", item: refs[0] });
                          requestAnimationFrame(() =>
                            document
                              .querySelector(".canvas")
                              ?.scrollIntoView({ block: "nearest" }),
                          );
                        }}
                      >
                        {t("Map cited records", "图谱聚焦引用")} · {refs.length}
                      </button>
                    )}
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
                    <small>
                      {t("Rule-based topic · ", "规则主题 · ")}
                      {current.topic}
                    </small>
                    {(refs.length
                      ? refs.map((id) => get(id)!)
                      : [
                          current,
                          ...filtered
                            .filter(
                              (x) =>
                                x.id !== current.id &&
                                x.topic === current.topic,
                            )
                            .slice(0, 4),
                        ]
                    ).map((x) => (
                      <button
                        className="compareRow"
                        key={x.id}
                        onClick={() => inspect(x.id)}
                      >
                        <b>{key(x)}</b> {badge(x, false)}
                        <span>{x.title}</span>
                        <small>
                          {t("Closes", "直接关闭")}{" "}
                          {x.issues
                            .filter((e) => closedBy(x, e))
                            .map((e) => e.name)
                            .join(", ") || "—"}{" "}
                          · CI{" "}
                          {x.evidence.find((e) => e.check)?.check ||
                            t("unknown", "未知")}
                        </small>
                      </button>
                    ))}
                  </>
                )}
                {!summary && (
                  <>
                    {" "}
                    {panel === "proof" && (
                      <button
                        className="node-ask"
                        onClick={() => {
                          lock(true);
                          follow([]);
                          show("ask");
                        }}
                      >
                        {t("Research this node", "研究当前节点")}
                      </button>
                    )}
                    {panel !== "proof" && <h3>{key(current)}</h3>}
                    {badge(current, false)}
                    <p>{current.title}</p>
                    <small>
                      {current.date} · {current.topic}
                    </small>{" "}
                    {current.url && (
                      <a target="_blank" rel="noreferrer" href={current.url}>
                        GitHub <ExternalLink />
                      </a>
                    )}
                    {current.issues.map((x) => (
                      <p key={x.name}>
                        {x.url ? (
                          <a href={x.url} target="_blank" rel="noreferrer">
                            {x.name} <ExternalLink />{" "}
                          </a>
                        ) : (
                          x.name + " "
                        )}
                        {x.title} · {x.state} ·{" "}
                        {closedBy(current, x)
                          ? t("Direct closure", "直接关闭")
                          : t("Closure unconfirmed", "未确认直接关闭")}
                      </p>
                    ))}
                    <details>
                      <summary>
                        {t("Attribution by source", "逐项归属")}
                      </summary>
                      {contributions(current).map((event, i) => (
                        <p key={i}>
                          <b>@{event.name}</b> · {event.role}{" "}
                          {event.at?.slice(0, 10)} {event.sha?.slice(0, 8)}{" "}
                          {event.url && (
                            <a
                              href={event.url}
                              target="_blank"
                              rel="noreferrer"
                            >
                              {t("Source", "来源")} ↗
                            </a>
                          )}
                        </p>
                      ))}
                    </details>
                    {[...new Set(current.actors.map((a) => a.name))].map(
                      (name) => (
                        <span className="person" key={name}>
                          @{name} · {actorRoles(name, current, zh)}
                        </span>
                      ),
                    )}
                    {current.evidence.map((e, i) => (
                      <p key={i}>
                        {e.url ? (
                          <a href={e.url} target="_blank" rel="noreferrer">
                            {e.label}{" "}
                            {e.type === "change" && (
                              <small>
                                {e.changeType} +{e.additions} −{e.deletions} ·{" "}
                                {e.sha?.slice(0, 8)}{" "}
                              </small>
                            )}
                            {e.at &&
                              !e.label.includes(e.at.slice(0, 10)) &&
                              e.at.slice(0, 10)}{" "}
                            {e.authors?.map((name) => "@" + name).join(" · ")}{" "}
                            <ExternalLink />
                          </a>
                        ) : (
                          e.label
                        )}
                      </p>
                    ))}
                    <button
                      onClick={() => {
                        openCase(current);
                      }}
                    >
                      {t("Read without playing", "只看案例，不播放")}
                    </button>
                  </>
                )}
              </aside>
            )}
          </article>
          {!reading && (
            <div className="canvas" ref={screen.ref} data-full={screen.full}>
              <div className="row chart-toolbar">
                <div className="view-switch" aria-busy={!!pending}>
                  {[
                    "focus",
                    "map",
                    "space",
                    "sun",
                    "path",
                    ...(d.network ? ["people"] : []),
                  ].map((v, i) => {
                    const Icon = viewIcons[i];
                    const label = (
                      zh
                        ? [
                            "工程图",
                            "关系图",
                            "3D 星图",
                            "旭日图",
                            "讲解",
                            "协作",
                          ]
                        : [
                            "Evidence map",
                            "Network",
                            "3D",
                            "Sunburst",
                            "Tour",
                            "People",
                          ]
                    )[i];
                    return (
                      <button
                        className="with-icon"
                        aria-label={label}
                        aria-pressed={view === v}
                        key={v}
                        data-view={v}
                        data-pending={pending === v}
                        onClick={() => {
                          play(false);
                          void switchTo(v, () => {
                            if (v === view) return;
                            if (
                              (view === "focus" ||
                                (read("item") && current?.id !== item?.id)) &&
                              v === "path" &&
                              graphRows.length
                            ) {
                              const tour = cases.get(current.id)!;
                              jump(
                                tour,
                                tour.steps.findIndex(
                                  (s) => s.ref === current.id,
                                ),
                                false,
                                false,
                                "stage",
                              );
                              return;
                            }
                            change({ view: v, read: "" });
                          });
                        }}
                      >
                        <Icon />
                        <span>{label}</span>
                      </button>
                    );
                  })}
                </div>
                <button
                  className="icon-btn reset-chart"
                  disabled={view === "path"}
                  aria-hidden={view === "path"}
                  {...hint(t("Reset graph", "重置图谱"))}
                  onClick={() =>
                    transition("both", () => {
                      pin([]);
                      cameras.current.clear();
                      rebuild((n) => n + 1);
                      selectNode(new Map());
                      change(clear);
                    })
                  }
                >
                  <RotateCcw />
                </button>
                <button
                  className="with-icon fullscreen-toggle"
                  onClick={screen.toggle}
                  aria-label={
                    screen.full
                      ? t("Exit fullscreen", "退出全屏")
                      : t("Fullscreen", "全屏")
                  }
                >
                  {screen.full ? <Minimize2 /> : <Maximize2 />}
                  <span>
                    {screen.full
                      ? t("Exit fullscreen", "退出全屏")
                      : t("Fullscreen", "全屏")}
                  </span>
                </button>
              </div>
              {screen.blocked && (
                <p role="status">
                  {t(
                    "Fullscreen unavailable. Open the site in a browser tab and allow fullscreen.",
                    "浏览器未允许全屏，请在独立标签页打开并允许全屏。",
                  )}
                </p>
              )}
              {screen.full && panel === "proof" && (
                <div className="screen-info">
                  <b>{key(current)}</b> {current.title} {badge(current, false)}
                  <button
                    onClick={() => {
                      void screen.toggle();
                      togglePlay();
                    }}
                  >
                    {t("Play this case", "播放此案例")}
                  </button>
                  <button onClick={resume}>{t("Back", "返回")}</button>
                </div>
              )}
              {!!pins.length && (
                <button onClick={() => pin([])}>
                  {t("Clear graph focus", "取消图谱聚焦")} ×
                </button>
              )}
              <div className="chart-scope" hidden={view === "path"}>
                <button
                  className="icon-btn"
                  id="spin"
                  hidden
                  {...hint(t("Rotate", "旋转"))}
                >
                  <Rotate3D />
                </button>
                {view === "focus" && !!graphRows.length && (
                  <label className="graph-picker">
                    <Waypoints />
                    {t("Focus", "当前贡献")}
                    <select
                      aria-label={t("Contribution in focus", "当前贡献")}
                      value={current.id}
                      onChange={(e) => {
                        setPanel("");
                        saved.current = null;
                        play(false);
                        change({ item: e.target.value });
                      }}
                    >
                      {graphRows.map((r) => (
                        <option key={r.id} value={r.id}>
                          {key(r)} · {r.title}
                        </option>
                      ))}
                    </select>
                  </label>
                )}
                {chartProof && !screen.full && !overviewMap && (
                  <button className="chart-details" onClick={revealDetails}>
                    #{current.number} {t("Details", "详情")} ↓
                  </button>
                )}
                {overviewMap && (
                  <div className="map-summary">
                    <small>
                      {t("Repositories", "仓库")} · {Math.min(12, groups.size)}{" "}
                      / {groups.size}
                    </small>
                    <button
                      onClick={() =>
                        transition("both", () => change({ dense: "1" }))
                      }
                    >
                      {t("Show records", "展开记录")}
                    </button>
                  </div>
                )}
                {view !== "focus" && !overviewMap && view !== "path" && (
                  <div className="scope-label">
                    <span>{repo || t("All repositories", "全部仓库")}</span>
                    <small>
                      {graphRows.length} {t("records", "条记录")}
                    </small>
                  </div>
                )}
              </div>
              <div id="scene" data-view-name={view}>
                {pending && (
                  <span className="chart-wait" role="status">
                    {t("Loading view…", "正在加载视图…")}
                  </span>
                )}
                <div ref={mount} id="stage" />
                {view === "focus" && !!graphRows.length && (
                  <EvidenceGraph
                    item={current}
                    zh={zh}
                    focus={node}
                    select={(id) =>
                      selectNode((prev) => new Map(prev).set(current.id, id))
                    }
                  />
                )}
                {view === "path" && (
                  <Stage
                    film={{
                      caption: narration,
                      transport,
                      source: step.source,
                    }}
                    slides={doc === overview ? slides : undefined}
                    onSeek={(ms) => {
                      seek(ms);
                      resetClock((n) => n + 1);
                    }}
                    onRead={(id) => openCase(get(id)!)}
                    speed={speed}
                    steps={doc.steps}
                    idx={idx}
                    lookup={get}
                    zh={zh}
                    onJump={(i) => jump(doc, i)}
                    running={running}
                    elapsed={elapsed}
                  />
                )}
                {view === "people" && (
                  <Network
                    rows={graphRows}
                    user={d.user}
                    selected={current.id}
                    pick={pick}
                    focus={(actor) =>
                      transition("both", () => change({ actor }))
                    }
                    zh={zh}
                  />
                )}
                <div id="tip" hidden />
                {(error ||
                  (!graphRows.length &&
                    view !== "people" &&
                    view !== "path")) && (
                  <p className="empty">
                    {error
                      ? t(
                          "View unavailable · use list below",
                          "图形不可用，请用列表",
                        )
                      : t("No results", "暂无结果")}
                    <button
                      onClick={() => {
                        if (error) rebuild((n) => n + 1);
                        else {
                          pin([]);
                          change(clear);
                        }
                      }}
                    >
                      {error
                        ? t("Retry", "重试")
                        : t("Reset filters", "重置筛选")}
                    </button>
                  </p>
                )}
              </div>
              {!overviewMap &&
                ["map", "sun", "space", "people"].includes(view) && (
                  <div className="legend">
                    <div className="legend-line">
                      <b>{t("Color", "颜色")}</b>
                      {Object.entries(palette)
                        .filter(
                          ([code]) =>
                            shownStates.has(code) ||
                            (code === "UNKNOWN" &&
                              [...shownStates].some(
                                (k) => !Object.hasOwn(palette, k),
                              )),
                        )
                        .map(([code, [color, en, cn]]) => (
                          <span key={code} data-status={code}>
                            {recordLegend && code !== "UNKNOWN" ? (
                              [
                                ...new Set(
                                  graphRows
                                    .filter((r) => r.state === code)
                                    .map((r) => r.kind),
                                ),
                              ].map((kind) => (
                                <i
                                  className="legend-mark"
                                  key={kind}
                                  style={{ color }}
                                >
                                  <ActivityIcon item={{ kind, state: code }} />
                                </i>
                              ))
                            ) : (
                              <i style={{ background: color }} />
                            )}
                            {zh ? cn : en}
                          </span>
                        ))}
                    </div>
                    {view !== "people" && view !== "sun" && (
                      <div className="legend-line">
                        <b>{t("Shape", "形状")}</b>
                        <span>● PR</span>
                        <span>◆ Issue</span>
                        <span>■ {t("Review", "评审")}</span>
                        <span>
                          {view === "map"
                            ? t("⬢ Repo", "⬢ 仓库")
                            : t("Gray · repos", "灰色为仓库")}
                        </span>
                        {(view === "map" && !repo && groups.size > 1) ||
                        filtered.length > 36 ||
                        groups.size > 12 ? (
                          <button
                            onClick={() =>
                              transition("both", () =>
                                change({ dense: read("dense") ? "" : "1" }),
                              )
                            }
                          >
                            {read("dense")
                              ? t("Simplify", "精简")
                              : t("Show more", "展开更多")}
                          </button>
                        ) : null}
                      </div>
                    )}
                  </div>
                )}
              <small>
                {view === "path"
                  ? null
                  : view === "focus"
                    ? t(
                        "Select a node to see its source. The graph shows selected evidence.",
                        "点击节点查看来源。图中仅展示部分证据。",
                      )
                    : view === "people"
                      ? t(
                          "Shared activity · 6 accounts / 8 records",
                          "公开共同活动 · 最多 6 个账号和 8 条记录",
                        )
                      : t(
                          view === "sun"
                            ? "Inner ring groups contributions. Outer ring shows status. Select a row for details."
                            : "Select a repo to filter, or a record to explore.",
                          view === "sun"
                            ? "内圈看分组，外圈看状态。点列表逐层查看详情。"
                            : "点仓库缩小范围，点贡献节点查看证据或播放。",
                        )}
              </small>
            </div>
          )}
        </section>
      )}
      {!home && (records || view !== "path") && (
        <>
          <div className="hero">
            <h2 id="explore">
              <Compass />
              {records
                ? t("Contributions", "贡献记录")
                : t("Explore contributions", "贡献探索")}{" "}
              <small>
                {filtered.length} / {all.length}
              </small>
            </h2>
            <small>
              {new Date(d.at).toLocaleString()}{" "}
              {Date.now() - Date.parse(d.at) > 64800000
                ? t(" · ⚠ stale", " · ⚠ 数据可能过期")
                : ""}
            </small>
          </div>
          <div className="filters">
            <input
              type="search"
              aria-label={t("Search contributions", "搜索贡献")}
              value={q}
              onChange={(e) => {
                play(false);
                filterBy({ q: e.target.value }, !!q, e.currentTarget);
              }}
              placeholder={t("Title, repo, #number", "标题、仓库、编号")}
            />
            <button
              className="with-icon"
              onClick={(e) => filterBy(clear, false, e.currentTarget)}
            >
              <X />
              {t("Clear", "清空")}
            </button>
          </div>

          <div className="quick">
            {Object.entries(
              zh
                ? {
                    "": "全部",
                    MERGED: "已合并",
                    OPEN: "开放中",
                    issue: "Issue",
                    review: "评审",
                  }
                : {
                    "": "All",
                    MERGED: "Merged",
                    OPEN: "Open",
                    issue: "Issues",
                    review: "Reviews",
                  },
            ).map(([value, label]) => (
              <button
                key={value}
                aria-pressed={kind === value}
                onClick={(e) =>
                  filterBy({ kind: value }, false, e.currentTarget)
                }
              >
                {label}
              </button>
            ))}
          </div>
          <details
            className="advanced"
            key={records ? "records" : explore ? "explore" : "graph"}
            open={!records && !explore}
          >
            <summary>
              <SlidersHorizontal /> {t("Filters and statistics", "筛选与统计")}{" "}
              {[
                repo,
                actor,
                read("year"),
                read("day"),
                read("fix") && t("Community fixes", "社区问题修复"),
              ]
                .filter(Boolean)
                .join(" · ")}
            </summary>
            <div className="filters">
              <select
                aria-label={t("Repository", "仓库")}
                value={repo}
                onChange={(e) =>
                  filterBy({ repo: e.target.value }, false, e.currentTarget)
                }
              >
                <option value="">{t("All repositories", "全部仓库")}</option>
                {[...new Set(all.map((x) => x.repo))].sort().map((name) => (
                  <option key={name}>{name}</option>
                ))}
              </select>
              <select
                value={kind}
                aria-label="State"
                onChange={(e) =>
                  filterBy({ kind: e.target.value }, false, e.currentTarget)
                }
              >
                <option value="">{t("All roles", "全部")}</option>
                {["pr", "issue", "review", "MERGED", "OPEN", "CLOSED"].map(
                  (k) => (
                    <option key={k}>{k}</option>
                  ),
                )}
              </select>
              {d.network && (
                <select
                  value={actor}
                  aria-label="Collaborators"
                  onChange={(e) =>
                    filterBy({ actor: e.target.value }, false, e.currentTarget)
                  }
                >
                  <option value="">{t("Collaborators", "协作账号")}</option>
                  {[
                    ...new Set(all.flatMap((i) => i.actors.map((a) => a.name))),
                  ].map((n) => (
                    <option key={n}>{n}</option>
                  ))}
                </select>
              )}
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
              {reviews.length > 0 && (
                <small>
                  {t(
                    "Review events on " +
                      reviewPRs.size +
                      " PRs · " +
                      externalReviews.size +
                      " with other identified authors",
                    "评审事件涉及 " +
                      reviewPRs.size +
                      " 个 PR · 其中 " +
                      externalReviews.size +
                      " 个能确认由他人发起",
                  )}
                </small>
              )}
              {(totals[5] > 0 || read("fix")) && (
                <button
                  aria-pressed={!!read("fix")}
                  onClick={(e) =>
                    filterBy(
                      { fix: read("fix") ? "" : "1" },
                      false,
                      e.currentTarget,
                    )
                  }
                >
                  <ShieldCheck /> {t("Community fixes", "社区问题修复")} ·{" "}
                  {totals[5]}
                </button>
              )}
              {[...new Set(all.map((i) => i.topic).filter(Boolean))].map(
                (topic) => (
                  <button
                    key={topic}
                    aria-pressed={q === topic}
                    onClick={(e) =>
                      filterBy(
                        { q: topic === q ? "" : topic || "" },
                        false,
                        e.currentTarget,
                      )
                    }
                  >
                    {topic}
                  </button>
                ),
              )}
            </div>
            {d.partial.length > 0 && (
              <details>
                <summary>
                  {t("Coverage limits", "覆盖缺口")} ({d.partial.length})
                </summary>
                {d.partial.join(" · ")}
              </details>
            )}
          </details>
          <History
            network={d.network}
            user={d.user}
            demo={d.demo}
            all={all}
            rows={filtered}
            year={read("year")}
            day={read("day")}
            zh={zh}
            at={d.at}
            select={(day, year) => {
              play(false);
              filterBy(
                { day, year },
                !!read("day") && year === read("year"),
                document.querySelector<HTMLElement>(".history .filters") ??
                  undefined,
              );
            }}
          />
          {explore && (
            <div className="chart-links">
              {[
                "map",
                "focus",
                "space",
                "sun",
                ...(d.network ? ["people"] : []),
              ].map((v, i) => (
                <button
                  key={v}
                  onClick={() => {
                    change({ view: v, read: "" });
                    window.scrollTo(0, 0);
                  }}
                >
                  {
                    (zh
                      ? ["关系图", "工程图", "3D 星图", "旭日图", "协作"]
                      : [
                          "Network",
                          "Evidence map",
                          "3D",
                          "Sunburst",
                          "People",
                        ])[i]
                  }{" "}
                  ↗
                </button>
              ))}
            </div>
          )}
          <details
            className="distribution"
            key={String(explore)}
            open={explore}
          >
            <summary>
              <BarChart3 />{" "}
              {t(
                "Volume by repository · current filters",
                "按仓库查看贡献数 · 当前筛选",
              )}
            </summary>
            {[...groups]
              .sort((a, b) => b[1].length - a[1].length)
              .map(([name, rows]) => (
                <button
                  className="entry"
                  key={name}
                  onClick={() => {
                    change({
                      repo: name,
                      ...(explore ? { view: "records" } : {}),
                    });
                    window.scrollTo(0, 0);
                  }}
                >
                  <span>{name}</span>
                  <progress max={largest} value={rows.length} />
                  <b>
                    {rows.length} / {filtered.length}
                  </b>
                </button>
              ))}
          </details>
          {!filtered.length && (
            <p className="empty">
              {t(
                "No records match these filters. Clear a filter or search another title.",
                "没有匹配记录，请调整筛选条件或更换关键词。",
              )}
              {(view === "path" || view === "people") && (
                <button onClick={() => change(clear)}>
                  {t("Reset filters", "重置筛选")}
                </button>
              )}
            </p>
          )}
          {explore ? (
            <button
              className="results-link"
              onClick={() => navigate("records")}
            >
              {t("Browse matching records", "浏览匹配记录")} · {filtered.length}{" "}
              →
            </button>
          ) : (
            <>
              <div className="list">
                {byDate.slice(0, limit).map((x, index) => (
                  <React.Fragment key={x.id}>
                    {byDate[index - 1]?.date.slice(0, 7) !==
                      x.date.slice(0, 7) && <h3>{x.date.slice(0, 7)}</h3>}
                    <button
                      key={x.id}
                      className="entry"
                      onClick={() => {
                        openCase(x);
                      }}
                    >
                      <small>
                        {x.repo}
                        <time>{x.date}</time>
                      </small>
                      <span>{x.title}</span>
                      {badge(x)}
                    </button>
                  </React.Fragment>
                ))}
              </div>
              {filtered.length > limit && (
                <button onClick={() => more(limit + 150)}>
                  {t("More", "更多")}
                </button>
              )}
              <footer>
                {filtered.length > limit ? limit + " / " : ""}
                {filtered.length} ·{" "}
                {t("Topic suggestions are rule-based.", "主题由规则推荐。")}{" "}
                {d.demo
                  ? t("All records are fictional.", "当前全部为虚构示例。")
                  : ""}
              </footer>
            </>
          )}
        </>
      )}
      {!theater && (
        <footer className="site-end">
          {d.demo ? (
            <a href="https://wufei-png.github.io/wufei-png/contributions/">
              {t(
                "Explore Wu Fei’s real contributions ↗",
                "查看吴非的真实贡献 ↗",
              )}
            </a>
          ) : (
            <a href="https://wufei-png.github.io/contribtour/">
              Powered by ContribTour
            </a>
          )}
          {!d.profile && (
            <a
              className="studioLink with-icon"
              referrerPolicy="same-origin"
              href={local ? "/" : "./studio/"}
            >
              <PanelsTopLeft />
              {t("Studio", "创作")}
            </a>
          )}
        </footer>
      )}
    </main>
  );
}
fetch(document.getElementById("root")?.dataset.snapshot || "data.json", {
  cache: "no-cache",
})
  .then(async (r) => ({
    data: await r.json(),
    local: r.headers.get("X-ContribTour-Studio") === "1",
  }))
  .then(({ data, local }) => {
    if (!location.hash && location.search) {
      const params = atlasRoute(location.search, data);
      if (params.size)
        history.replaceState(null, "", location.pathname + "#" + params);
    }
    createRoot(document.querySelector("#root")!).render(
      <App data={data} local={local} />,
    );
  })
  .catch(
    () =>
      (document.querySelector("#root")!.textContent = "Snapshot unavailable"),
  );
