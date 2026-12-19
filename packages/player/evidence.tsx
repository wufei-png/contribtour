import React from "react";
import {
  ExternalLink,
  FileText,
  CircleAlert,
  CodeXml,
  FlaskConical,
  Flag,
} from "lucide-react";
import { closedBy, key, type Activity, type Step } from "../core/index.ts";
import { sceneOf } from "./story.ts";
export const symbols = {
  record: FileText,
  problem: CircleAlert,
  change: CodeXml,
  test: FlaskConical,
  result: Flag,
};

type Delta = { added: number; removed: number };
export function LineDelta({ added, removed }: Delta) {
  const total = added + removed;
  return (
    <div className="line-delta">
      <div>
        <span>+{added}</span>
        <span>−{removed}</span>
      </div>
      {total > 0 && (
        <div className="line-bar" aria-hidden="true">
          <i style={{ width: (added / total) * 100 + "%" }} />
        </div>
      )}
    </div>
  );
}
type Fact = {
  diff?: Delta;
  label: string;
  value: string;
  url?: string;
  accent?: string;
};
export function evidenceRows(item: Activity, step: Step, zh: boolean): Fact[] {
  const t = (en: string, cn: string) => (zh ? cn : en);
  const phase = sceneOf(step, item);
  const evidence = item.evidence;
  const source = evidence.find((e) => step.source && step.source === e.url);
  const issue =
    item.issues.find((i) => i.url && i.url === step.source) ??
    item.issues.find((i) => closedBy(item, i)) ??
    item.issues[0];
  const files = evidence.filter(
    (e) => e.type === "change" || e.label.startsWith("Diff · "),
  );
  const commits = evidence.filter(
    (e) => e.type === "commit" || e.label.startsWith("Commit "),
  );
  const check = source?.check ? source : evidence.find((e) => e.check);
  const author = item.actors.find((a) => a.role === "AUTHOR");
  const names = (a?: string[]) =>
    a?.map((n) => "@" + n).join(", ") || t("Unattributed", "未记录署名");
  const ci = {
    label: t("Check rollup", "检查汇总"),
    value: check
      ? check.check +
        " · " +
        (check.sha?.slice(0, 8) || t("version unknown", "版本未知"))
      : t("No CI result in snapshot", "快照没有 CI 结果"),
    url: check?.url,
    accent:
      check?.check === "FAILURE"
        ? "var(--negative)"
        : check?.check === "SUCCESS"
          ? "var(--positive)"
          : undefined,
  };
  const state = {
    label:
      item.kind === "review"
        ? t("Review", "评审")
        : item.kind === "issue"
          ? "Issue"
          : "PR",
    value: key(item) + " · " + item.state,
    url: item.url,
  };
  const related = issue
    ? {
        label: t("Issue", "关联问题"),
        value:
          issue.name +
          " · " +
          (closedBy(item, issue)
            ? t("Closed by this PR", "由该 PR 直接关闭")
            : issue.state),
        url: issue.url,
      }
    : {
        label: t("Closure", "关闭关系"),
        value: t("No direct closure recorded", "未记录直接关闭关系"),
      };
  const original = {
    label: t("Opened by", "发起人"),
    value:
      (author ? "@" + author.name : t("Unknown", "未记录")) + " · " + item.date,
    url: item.url,
  };
  const fileRow = (e: Activity["evidence"][number]) => ({
    label: t("File", "文件"),
    diff:
      e.additions != null && e.deletions != null
        ? { added: e.additions, removed: e.deletions }
        : undefined,
    value: e.path || e.label.replace(/^Diff · /, ""),
    url: e.url,
  });
  const commitRow = (e: Activity["evidence"][number]) => ({
    label: e.sha?.slice(0, 8) || e.label,
    value: names(e.authors),
    url: e.url,
  });
  if (!item.url && item.example && phase !== "result") {
    const i = zh ? 1 : 0;
    const { input, before, after, risk, check } = item.example;
    const sample = { label: t("Input", "示例输入"), value: input[i] };
    const old = {
      label: t("Before", "修复前"),
      value: before[i],
      accent: "var(--negative)",
    };
    const fixed = {
      label: t("After", "修复后"),
      value: after[i],
      accent: "var(--positive)",
    };
    if (phase === "problem")
      return [sample, old, { label: t("Risk", "影响"), value: risk[i] }];
    if (phase === "test")
      return [
        sample,
        { label: t("Procedure", "测试操作"), value: check[i] },
        { ...fixed, label: t("Expected", "预期结果") },
      ];
    return [sample, old, fixed];
  }
  if (phase === "result")
    return item.kind === "pr"
      ? [state, related, ci]
      : [state, { label: t("Subject", "主题"), value: item.title }];
  if (phase === "problem" && issue && item.kind === "pr")
    return [
      step.generated?.slot?.startsWith("issue:")
        ? {
            label: t("Issue status", "问题状态"),
            value: issue.state,
            url: issue.url,
          }
        : {
            label: t("Reported", "问题描述"),
            value: issue.title,
            url: issue.url,
          },
      {
        label: t("Reporter", "报告人"),
        value: issue.reporter ? "@" + issue.reporter : t("Unknown", "未记录"),
      },
      related,
    ];
  if (phase === "test")
    return [
      ...(source && files.includes(source) ? [fileRow(source)] : [state]),
      ci,
      ...(source?.check
        ? [related]
        : [
            {
              label: t("Scope", "证据范围"),
              value: t(
                "The check rollup applies to a revision, not to an individual test.",
                "检查汇总对应整个版本，不能据此判断某个测试是否通过。",
              ),
            },
          ]),
    ];
  if (source && files.includes(source))
    return [
      fileRow(source),
      {
        label: t("Revision", "文件版本"),
        value:
          [source.changeType, source.sha?.slice(0, 12)]
            .filter(Boolean)
            .join(" · ") || t("Unknown", "未知"),
        url: source.url,
      },
      ci,
    ];
  if (source && commits.includes(source))
    return [
      {
        label: t("Credited to", "提交署名"),
        value: names(source.authors),
        url: source.url,
      },
      {
        label: t("PR author", "PR 发起人"),
        value: author ? "@" + author.name : t("Unknown", "未记录"),
        url: item.url,
      },
      ...commits
        .filter((c) => c !== source)
        .slice(0, 1)
        .map(commitRow),
    ];
  if (source?.type === "review" || item.kind === "review")
    return [
      state,
      {
        label: t("Reviewer", "评审人"),
        value: names(source?.authors),
        url: source?.url,
      },
      {
        label: t("PR author", "PR 作者"),
        value: author ? "@" + author.name : t("Unknown", "未记录"),
      },
    ];
  return [
    original,
    ...(item.kind === "pr"
      ? [
          issue
            ? related
            : {
                label: t("In snapshot", "已采集"),
                value: t(
                  commits.length + " commits · " + files.length + " files",
                  commits.length + " 次提交 · " + files.length + " 个文件",
                ),
              },
          ci,
        ]
      : [state]),
  ];
}
export function EvidenceRows({
  rows,
  active,
}: {
  rows: Fact[];
  active?: number;
}) {
  const el = React.useRef<HTMLDivElement>(null);
  React.useLayoutEffect(() => {
    const focus = el.current?.querySelector<HTMLElement>('[data-focus="now"]');
    const frame = focus?.closest<HTMLElement>(".scene-art");
    if (!focus || !frame) return;
    const box = frame.getBoundingClientRect(),
      row = focus.getBoundingClientRect();
    if (row.bottom > box.bottom) frame.scrollTop += row.bottom - box.bottom + 6;
    if (row.top < box.top || active === 0) frame.scrollTop = 0;
  }, [active]);
  return (
    <div className="evidence-rows" ref={el}>
      {rows.map((row, i) => (
        <div
          key={i}
          data-focus={
            active === undefined
              ? undefined
              : active === i
                ? "now"
                : active > i
                  ? "past"
                  : "next"
          }
          style={{ color: row.accent }}
        >
          <small>{row.label}</small>
          {row.url ? (
            <a href={row.url} target="_blank" rel="noreferrer">
              {row.value} <ExternalLink />
            </a>
          ) : (
            <span>{row.value}</span>
          )}
          {row.diff && <LineDelta {...row.diff} />}
        </div>
      ))}
    </div>
  );
}
