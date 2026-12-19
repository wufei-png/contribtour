import { beatAt, type Beat, type Slide } from "./guide.ts";
import { useShot } from "./motion.ts";
import {
  GitMerge,
  Play,
  Pause,
  Layers,
  FolderGit2,
  BookOpen,
  ExternalLink,
} from "lucide-react";
import { sceneOf, story } from "./story.ts";
import { LineDelta, EvidenceRows, evidenceRows, symbols } from "./evidence.tsx";
import React, { useEffect, useRef } from "react";
import type { Activity, Step } from "../core/index.ts";

import "./stage.css";

// Each diagram belongs to a fictional fixture. Never infer execution from a PR title.
function ExampleDiagram({
  kind,
  fixed,
  zh,
}: {
  kind: NonNullable<Activity["example"]>["diagram"];
  fixed: boolean;
  zh: boolean;
}) {
  if (!kind) return null;
  const cells = {
    stream: [
      "A",
      "B",
      zh ? "断网" : "Offline",
      fixed ? "ConnectionClosed" : zh ? "结束" : "End",
    ],
    slides: ["1", "2", "3", "4", "5"],
    padding: ["1", "2", "3", "3"],
    retry: ["Hel", "Hello"],
    cancel: [zh ? "取消" : "Cancel", zh ? "写入" : "Write"],
  }[kind];
  const affected = {
    stream: [3],
    slides: [0, 4],
    padding: [3],
    retry: [0],
    cancel: [1],
  }[kind];
  return (
    <div className="example-diagram" aria-hidden="true" data-fixed={fixed}>
      {cells.map((cell, i) => (
        <span
          key={i}
          data-affected={affected.includes(i)}
          data-skip={fixed && kind !== "stream" && affected.includes(i)}
        >
          {cell}
        </span>
      ))}
    </div>
  );
}
// A single static contour print. Only evidence moves with the playhead.
const Contours = React.memo(function Contours() {
  return (
    <svg
      className="contours"
      viewBox="0 0 1200 300"
      preserveAspectRatio="none"
      fill="none"
      aria-hidden="true"
    >
      {Array.from({ length: 45 }, (_, i) => (
        <path
          key={i}
          opacity={0.52 - i * 0.01}
          d={`M0 ${210 + i * 2} C340 ${400 - i * 2},360 ${30 + i * 3},575 ${166 + i * 3} S875 ${-80 + i * 7},1200 ${80 + i * 3}`}
        />
      ))}
    </svg>
  );
});
export function clock(seconds: number) {
  const n = Math.max(0, Math.floor(seconds));
  return (
    String(Math.floor(n / 60)).padStart(2, "0") +
    ":" +
    String(n % 60).padStart(2, "0")
  );
}
export function cue(step: Step, item: Activity, zh: boolean) {
  const kind = sceneOf(step, item);
  const source =
    step.source && item.evidence.find((e) => e.url === step.source);
  const [en, cn, tone] = {
    record: ["Record", "原始记录", "#91bfec"],
    problem: ["Problem", "问题", "#ffbd76"],
    change: ["Change", "改动", "#86c7ff"],
    test:
      source && source.check
        ? ["CI checks", "检查汇总", "#c2a5ff"]
        : source && source.label.startsWith("Diff · ")
          ? ["Test file", "测试文件", "#c2a5ff"]
          : ["Verification", "验证", "#c2a5ff"],
    result: ["Outcome", "结果", "#75e4c1"],
  }[kind];
  return {
    Icon:
      kind === "result" && item.kind === "pr" && item.state === "MERGED"
        ? GitMerge
        : symbols[kind],
    title: zh ? cn : en,
    tone,
  };
}
export function chapter(step: Step, item: Activity, zh: boolean) {
  const scene = cue(step, item, zh);
  const source = item.evidence.find(
    (e) => step.source && e.url === step.source,
  );
  if (source?.label.startsWith("Commit ") && source.authors?.length)
    return (zh ? "提交 · " : "Commit · ") + "@" + source.authors[0];
  if (step.generated?.slot?.startsWith("closure:"))
    return zh ? "关闭关联" : "Issue closure";
  const title =
    source?.type === "review"
      ? zh
        ? "评审反馈"
        : "Review"
      : source?.label.startsWith("Commit ")
        ? source.label
        : source?.path?.split("/").at(-1) || scene.title;
  return title;
}
type Props = {
  film?: {
    caption: React.ReactNode;
    transport: React.ReactNode;
    source?: string;
  };
  slides?: Map<string, Slide>;
  onSeek?: (ms: number) => void;
  onRead?: (id: string) => void;
  steps: Step[];
  idx: number;
  lookup: (id: string) => Activity | undefined;
  zh: boolean;
  onJump: (idx: number) => void;
  running: boolean;
  speed?: number;
  elapsed: number;
};
export function Stage({
  film,
  steps,
  slides,
  onSeek,
  onRead,
  idx,
  lookup,
  zh,
  onJump,
  running,
  elapsed,
  speed = 1,
}: Props) {
  const track = useRef<HTMLDivElement>(null);
  const step = steps[idx],
    item = lookup(step?.ref);
  useEffect(() => {
    const box = track.current,
      active = box?.querySelector<HTMLElement>("[aria-current=true]");
    if (box && active)
      box.scrollTo({
        left: active.offsetLeft - box.clientWidth / 2 + active.offsetWidth / 2,
        behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
          ? "instant"
          : "smooth",
      });
  }, [idx, step?.id]);
  const frame = useShot(
    item ? sceneOf(step, item) : undefined,
    step?.id,
    step?.seconds * 1000,
    elapsed,
    running,
    speed,
    step?.cameraKeys,
  );
  if (!item) return null;
  const scene = cue(step, item, zh);
  const data = story(step, item, zh);
  const t = (en: string, cn: string) => (zh ? cn : en);
  const prompts = {
    record: t("Who opened this?", "这条记录由谁发起？"),
    problem: t("What went wrong?", "原来发生了什么？"),
    change: t("What changed?", "修复前后有什么不同？"),
    test: t("How can we check it?", "怎样验证修复？"),
    result: t("What is confirmed?", "哪些结果已确认？"),
  };
  const slide = slides?.get(step.id);
  const rows = slide?.rows ?? evidenceRows(item, step, zh);
  const active = beatAt(elapsed, step.seconds, rows.length);
  const fact: Beat = rows[active];
  const Icon = slide?.summary ? Layers : slide ? FolderGit2 : scene.Icon;
  const pct = Math.min(100, elapsed / step.seconds / 10);
  const offset = steps.slice(0, idx).reduce((a, s) => a + s.seconds, 0);
  return (
    <div
      className={
        "storyboard" + (running ? " playing" : "") + (film ? " film" : "")
      }
      style={{ "--cue": scene.tone } as React.CSSProperties}
    >
      {!film && (
        <div className="counter">
          <span>
            {running ? <Play /> : <Pause />}{" "}
            {slide?.summary ? t("Portfolio", "个人导览") : item.repo}
          </span>
          <span>
            {clock(offset + elapsed / 1000)} /{" "}
            {clock(steps.reduce((a, s) => a + s.seconds, 0))}
          </span>
        </div>
      )}
      <div
        ref={frame}
        className="scene-art"
        data-scene={data.scene}
        key={step.id}
      >
        {film && <Contours />}
        <div className="story-copy">
          <div className="story-heading">
            <div className="cue-heading">
              <Icon />{" "}
              {film && !slide?.summary && (
                <span className="film-ref">
                  {item.repo} #{item.number}
                </span>
              )}{" "}
              {slide?.title ?? scene.title}
            </div>
            <strong
              className="cue-name lens"
              data-long={(slide?.headline ?? data.headline).length > 28}
              style={{ zoom: step.zoom || 1 }}
            >
              {slide?.headline ??
                (!item.url && item.example
                  ? prompts[data.scene]
                  : data.headline)}
            </strong>
            {film?.caption}
            {film?.source && (
              <a
                className="film-source"
                target="_blank"
                rel="noreferrer"
                href={film.source}
              >
                {t("Original evidence", "原始证据")}
                <ExternalLink />
              </a>
            )}
          </div>
          <div className="story-visual">
            {slide ? (
              <>
                <div
                  className="spotlight"
                  key={active}
                  data-beat={active}
                  data-number={/^\d+( \/ \d+)?$/.test(fact.value)}
                >
                  <small>{fact.label}</small>
                  {slide &&
                    !item.url &&
                    item.example &&
                    !slide.summary &&
                    active === 1 && <del>{rows[0].value}</del>}
                  {fact.url ? (
                    <a href={fact.url} target="_blank" rel="noreferrer">
                      {fact.value} <ExternalLink />
                    </a>
                  ) : (
                    <strong>{fact.value}</strong>
                  )}
                  {!item.url &&
                    item.example &&
                    !slide.summary &&
                    active < 2 && (
                      <ExampleDiagram
                        kind={item.example.diagram}
                        fixed={active === 1}
                        zh={zh}
                      />
                    )}
                  {fact.diff && <LineDelta {...fact.diff} />}
                  {fact.share != null && (
                    <div className="share">
                      <div style={{ width: fact.share * 100 + "%" }} />
                    </div>
                  )}
                </div>
                {step.id === "outcomes" && active === rows.length - 1 ? (
                  <div className="beat-nav">
                    {steps
                      .filter((x) => !slides?.get(x.id)?.summary)
                      .map((x) => (
                        <button key={x.id} onClick={() => onRead?.(x.ref)}>
                          <BookOpen /> {slides?.get(x.id)?.title}
                        </button>
                      ))}
                  </div>
                ) : (
                  <div className="beat-nav">
                    {rows.map((r, i) => (
                      <button
                        key={i}
                        aria-current={active === i}
                        onClick={() =>
                          onSeek?.(
                            Math.ceil((i * step.seconds * 1000) / rows.length),
                          )
                        }
                      >
                        {r.label}
                      </button>
                    ))}
                  </div>
                )}
              </>
            ) : (
              <>
                {!item.url && item.example && data.scene === "change" && (
                  <ExampleDiagram
                    kind={item.example.diagram}
                    zh={zh}
                    fixed={active === rows.length - 1 || (!running && !elapsed)}
                  />
                )}
                <EvidenceRows
                  rows={rows}
                  active={running || elapsed > 0 ? active : undefined}
                />
              </>
            )}
          </div>
        </div>
        <div
          className="shot-progress"
          style={{ transform: "scaleX(" + pct / 100 + ")" }}
        />
      </div>
      {film?.transport}
      <div className="path" ref={track}>
        {steps.map((s, i) => {
          const record = lookup(s.ref);
          if (!record) return null;
          const stage = cue(s, record, zh);
          const part = slides?.get(s.id);
          const title = part?.title ?? chapter(s, record, zh);
          const Symbol = part?.summary
            ? Layers
            : part
              ? FolderGit2
              : stage.Icon;
          return (
            <button
              key={s.id}
              type="button"
              aria-current={idx === i}
              data-past={i < idx}
              style={
                film && idx === i
                  ? ({ "--elapsed": pct + "%" } as React.CSSProperties)
                  : undefined
              }
              aria-label={`${i + 1} · ${title} · ${record.repo} #${record.number} · ${s.seconds}s`}
              onClick={() => onJump(i)}
            >
              {film && <Symbol />}
              <span>
                {film ? (
                  <small>{String(i + 1).padStart(2, "0")}</small>
                ) : (
                  <Symbol />
                )}{" "}
                {title}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
