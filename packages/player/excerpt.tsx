import React, { useEffect, useRef } from "react";
import type { Step } from "../core/index.ts";
import { captionAt } from "./captions.ts";
export function Excerpt({
  step,
  elapsed,
  zh,
}: {
  step: Step;
  elapsed: number;
  zh: boolean;
}) {
  const { line } = captionAt(step, elapsed, zh);
  const box = useRef<HTMLPreElement>(null);
  useEffect(() => {
    const el = box.current;
    if (el)
      el.scrollTop = Math.max(
        0,
        (el.querySelector<HTMLElement>("mark")?.offsetTop ?? 0) -
          el.clientHeight / 2,
      );
  }, [line, step.id]);
  if (!step.excerpt) return null;
  return (
    <div>
      <small>
        {zh
          ? "作者提供的代码片段 · 请核对原始证据"
          : "Author excerpt · check against source"}
      </small>
      <pre
        ref={box}
        style={{
          position: "relative",
          overflow: "auto",
          maxHeight: "12em",
          background: "var(--wash)",
          color: "var(--ink)",
          padding: "1em",
          borderRadius: 10,
        }}
      >
        {step.excerpt.split("\n").map((v, i) => {
          const row = String(i + 1).padStart(3) + "  " + v;
          return (
            <React.Fragment key={i}>
              {i + 1 === line ? <mark>{row}</mark> : row}
              {"\n"}
            </React.Fragment>
          );
        })}
      </pre>
    </div>
  );
}
