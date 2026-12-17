import { useShot } from "./motion.ts";
import { GitMerge, Play, Pause } from "lucide-react";
import { sceneOf, story } from "./story.ts";
import { Illustration, symbols } from "./illustration.tsx";
import React, { useEffect, useRef } from "react";
import type { Activity, Step } from "../core/index.ts";

import "./stage.css";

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
type Props = {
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
  steps,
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
  const pct = Math.min(100, elapsed / step.seconds / 10);
  const offset = steps.slice(0, idx).reduce((a, s) => a + s.seconds, 0);
  return (
    <div
      className={"storyboard" + (running ? " playing" : "")}
      style={{ "--cue": scene.tone } as React.CSSProperties}
    >
      <div className="counter">
        <span>
          {running ? <Play /> : <Pause />} {item.repo}
        </span>
        <span>
          {clock(offset + elapsed / 1000)} /{" "}
          {clock(steps.reduce((a, s) => a + s.seconds, 0))}
        </span>
      </div>
      <div
        ref={frame}
        className="scene-art"
        data-scene={data.scene}
        key={step.id}
      >
        <Illustration data={data} zoom={step.zoom || 1} />
        <div className="story-copy">
          <div className="cue-heading">
            <scene.Icon />
            {scene.title}
          </div>
          <strong className="cue-name">{data.headline}</strong>
          <div className="cue-detail detail-reveal">{data.detail}</div>
          <small
            className={
              data.meta.startsWith("CI · ") && data.ci === "FAILURE"
                ? "failed"
                : ""
            }
          >
            {data.meta}
          </small>
        </div>
        <div
          className="shot-progress"
          style={{ transform: "scaleX(" + pct / 100 + ")" }}
        />
      </div>
      <div className="path" ref={track}>
        {steps.map((s, i) => {
          const record = lookup(s.ref);
          if (!record) return null;
          const stage = cue(s, record, zh);
          return (
            <button
              key={s.id}
              type="button"
              aria-current={idx === i}
              data-past={i < idx}
              aria-label={`${i + 1} · ${stage.title} · ${record.repo} #${record.number} · ${s.seconds}s`}
              onClick={() => onJump(i)}
            >
              <span>
                <stage.Icon /> {stage.title}
              </span>
              <small>
                {String(i + 1).padStart(2, "0")}
                {" · "}
                {s.ref !== step.ref ? "#" + record.number + " · " : ""}
                {s.seconds}s
              </small>
            </button>
          );
        })}
      </div>
    </div>
  );
}
