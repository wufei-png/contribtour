import {
  FileText,
  CircleAlert,
  GitMerge,
  FlaskConical,
  CodeXml,
  Flag,
} from "lucide-react";
import { closedBy } from "../core/index.ts";
import React, { useEffect, useRef } from "react";
import type { Activity, Step } from "../core/index.ts";
import { key } from "../core/index.ts";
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
  const source = step.source;
  const issue = item.issues.find((i) => source && i.url === source);
  const ev = item.evidence.find(
    (e) => source && source !== item.url && e.url === source,
  );
  const id = step.scene || step.id.split("-").at(-1);
  if (id === "record")
    return {
      Icon: FileText,
      title: zh ? "原始记录" : "Record",
      value: key(item),
      tone: "#91bfec",
    };
  if ((!step.scene && issue) || id === "problem")
    return {
      Icon: CircleAlert,
      title: zh ? "问题" : "Problem",
      value: issue?.name || item.issues[0]?.name || key(item),
      tone: "#ffbd76",
    };
  if (id === "result" || (!step.scene && ev?.label.startsWith("Merged ")))
    return {
      Icon: item.state === "MERGED" ? GitMerge : Flag,
      title: zh ? "结果" : "Outcome",
      value: ev?.label || item.state,
      tone: "#8ddbc5",
    };
  if (
    id === "test" ||
    (!step.scene &&
      (ev?.label.startsWith("GitHub check") || ev?.label.includes("test")))
  )
    return {
      Icon: FlaskConical,
      title: zh ? "验证" : "Verification",
      value: ev?.label || (zh ? "验证记录" : "Verification notes"),
      tone: "#bda9ff",
    };
  return {
    Icon: CodeXml,
    title: zh ? "工程记录" : "Change",
    value: ev?.label || key(item),
    tone: "#86c7ff",
  };
}
type Props = {
  steps: Step[];
  idx: number;
  lookup: (id: string) => Activity | undefined;
  zh: boolean;
  onJump: (idx: number) => void;
  running: boolean;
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
  if (!item) return null;
  const scene = cue(step, item, zh);
  const issue =
    item.issues.find((x) => step.source && x.url === step.source) ??
    item.issues[0];
  const check =
    item.evidence.find((e) => step.source && e.url === step.source && e.check)
      ?.check ?? item.evidence.find((e) => e.check)?.check;
  const left = [
    item.kind.toUpperCase() + " #" + item.number,
    item.date,
    issue
      ? "Issue " + issue.name.slice(issue.name.lastIndexOf("#"))
      : item.topic,
  ];
  const right = [
    item.state,
    check
      ? "CI · " + check
      : (zh ? "依据 " : "Sources ") + item.evidence.length,
    issue
      ? closedBy(item, issue)
        ? zh
          ? "直接关闭"
          : "Linked close"
        : (zh ? "关联 " : "Issue · ") + issue.state
      : "",
  ];

  const pct = Math.min(100, elapsed / step.seconds / 10);
  const offset = steps.slice(0, idx).reduce((a, s) => a + s.seconds, 0);
  return (
    <div
      className={"storyboard" + (running ? " playing" : "")}
      style={{ "--cue": scene.tone } as React.CSSProperties}
    >
      <div className="counter">
        <span>
          {running ? "●" : "Ⅱ"}　{item.repo}
        </span>
        <span>
          {clock(offset + elapsed / 1000)} /{" "}
          {clock(steps.reduce((a, s) => a + s.seconds, 0))}
        </span>
      </div>
      <div className="scene-art" key={step.id}>
        <div className="signal-stage">
          <svg
            viewBox="0 0 580 175"
            preserveAspectRatio="xMidYMid meet"
            aria-hidden="true"
          >
            <path
              className="wire"
              d="M0 89 H90 C180 89 188 88 230 88 H350 C413 88 410 89 491 89 H580"
            />
            <path
              className="wire"
              d="M5 139 H100 C180 139 167 88 245 88 H329 C412 88 406 39 491 39 H580 M5 39 H100 C180 39 167 88 245 88 H329 C412 88 406 139 491 139 H580"
            />
            <path
              className="signal"
              d="M0 139 H100 C180 139 167 88 245 88 H329 C412 88 406 39 491 39 H580"
            />
            {[39, 89, 139].map((y) => (
              <g key={y}>
                <circle cx="98" cy={y} r="4" />
                <circle cx="490" cy={y} r="4" />
              </g>
            ))}
            <g
              style={{
                transformOrigin: "290px 88px",
                transform: "scale(" + (step.zoom || 1) + ")",
              }}
            >
              <circle className="orbit" cx="290" cy="88" r="75" />
              <circle
                className="halo"
                cx="290"
                cy="88"
                r="61"
                pathLength="100"
                strokeDasharray={pct + " 100"}
                transform="rotate(-90 290 88)"
              />
              <circle className="core" cx="290" cy="88" r="51" />
              <text x="290" y="100" textAnchor="middle">
                {String(idx + 1).padStart(2, "0")}
              </text>
            </g>
          </svg>
          {[left, right].map((labels, side) => (
            <div
              key={side}
              className={"signal-labels " + (side ? "ends" : "starts")}
            >
              {labels.map((label, i) => (
                <span key={i} title={label}>
                  {label}
                </span>
              ))}
            </div>
          ))}
        </div>
        <div className="cue-heading">
          <scene.Icon />
          {scene.title}
        </div>
        <span className="cue-name" title={scene.value}>
          {scene.value}
        </span>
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
              onClick={() => onJump(i)}
              title={record.title}
            >
              <span>
                <stage.Icon /> {stage.title}
              </span>
              <small>
                {record.repo.split("/")[1]} #{record.number} · {s.seconds}s
              </small>
            </button>
          );
        })}
      </div>
    </div>
  );
}
