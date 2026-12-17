import React from "react";
import {
  CircleAlert,
  CodeXml,
  FileText,
  FlaskConical,
  GitMerge,
  Flag,
  Check,
  X,
  Minus,
} from "lucide-react";
import type { story } from "./story.ts";
type Data = ReturnType<typeof story>;
export const symbols = {
  record: FileText,
  problem: CircleAlert,
  change: CodeXml,
  test: FlaskConical,
  result: Flag,
};
function Node({ x, y, r = 6 }: { x: number; y: number; r?: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <circle r={r + 4} fill="currentColor" opacity=".11" />
      <circle r={r} stroke="currentColor" strokeWidth="2" fill="#102434" />
      <circle r={r * 0.4} fill="currentColor" />
    </g>
  );
}
function Stream({ d }: { d: string }) {
  return (
    <>
      <path className="trace" d={d} />
      <path className="travel" pathLength="1" d={d} />
    </>
  );
}
function Diagram({ data }: { data: Data }) {
  const { scene, merged, ci } = data;
  const Indicator = ci === "SUCCESS" ? Check : ci === "FAILURE" ? X : Minus;
  if (scene === "record")
    return (
      <>
        {[0, 1, 2].map((i) => (
          <g key={i} transform={`translate(${62 + i * 22},${61 - i * 13})`}>
            <g className={i === 2 ? "sheet" : undefined}>
              <rect
                width="145"
                height="119"
                rx="12"
                stroke="currentColor"
                fill="#11283e"
                strokeOpacity={0.35 + i * 0.22}
              />
              <path
                d="M18 25H124M18 51H87M18 66H112M18 81H72"
                className="trace"
              />
              {i === 2 && <FileText x="95" y="69" width="34" height="34" />}
            </g>
          </g>
        ))}
      </>
    );
  if (scene === "problem")
    return (
      <>
        <Stream d="M10 106H54L65 90L76 119L89 60L104 135L116 106H128" />
        <path className="trace faint" strokeDasharray="4 7" d="M192 106H310" />
        <circle
          cx="160"
          cy="106"
          r="70"
          className="trace faint"
          strokeDasharray="2 7"
        />
        <circle cx="160" cy="106" r="51" className="trace faint" />
        <circle className="pulse" cx="160" cy="106" r="64" />
        <circle cx="160" cy="106" r="31" className="medallion" />
        <CircleAlert x="143" y="89" width="34" height="34" />
        <Node x={30} y={106} />
        <Node x={284} y={106} />
      </>
    );
  if (scene === "change")
    return (
      <>
        <path className="trace faint" d="M17 147H301" />
        <Stream d="M53 147C107 147 78 65 139 65H286" />
        <Node x={53} y={147} />
        <Node x={246} y={147} />
        <Node x={124} y={67} />
        <Node x={286} y={65} />
        <rect
          x="163"
          y="38"
          width="66"
          height="54"
          rx="13"
          className="medallion"
        />
        <CodeXml x="178" y="47" width="36" height="36" />
        <path className="trace" d="M134 106h12m-6 -6v12M160 106h12" />
      </>
    );
  if (scene === "test")
    return (
      <>
        <path className="trace" d="M28 106H290" />
        <Stream d="M70 106C101 106 83 52 120 52H200C237 52 219 106 250 106H276" />
        <Stream d="M70 106C101 106 83 160 120 160H200C237 160 219 106 250 106H276" />
        <Node x={28} y={106} />
        <Node x={160} y={52} />
        <Node x={160} y={160} />
        <circle cx="160" cy="106" r="31" className="medallion" />
        <FlaskConical x="144" y="90" width="32" height="32" />
        <g
          className={
            ci === "FAILURE" ? "failed" : ci === "SUCCESS" ? "passed" : ""
          }
        >
          <circle cx="283" cy="106" r="18" className="medallion" />
          <Indicator x="272" y="95" width="22" height="22" />
        </g>
      </>
    );
  return (
    <>
      <path className="trace" d="M20 132H298" />
      {merged && (
        <>
          <Stream d="M35 57H107C155 57 129 132 196 132" />
          <Node x={35} y={57} />
          <Node x={106} y={57} />
        </>
      )}
      <Node x={58} y={132} />
      <Node x={294} y={132} />
      <circle
        cx="196"
        cy="132"
        r="58"
        className="trace faint"
        strokeDasharray="2 5"
      />
      <circle className="pulse" cx="196" cy="132" r="54" />
      <circle cx="196" cy="132" r="34" className="medallion" />
      {merged ? (
        <GitMerge x="178" y="114" width="36" height="36" />
      ) : (
        <Flag x="178" y="114" width="36" height="36" />
      )}
    </>
  );
}
export function Illustration({ data, zoom }: { data: Data; zoom: number }) {
  return (
    <svg
      className="story-art"
      aria-hidden="true"
      viewBox="0 0 320 212"
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <g className="camera" style={{ transform: "scale(" + zoom + ")" }}>
        <g className="lens">
          <Diagram data={data} />
        </g>
      </g>
    </svg>
  );
}
