import React, { useLayoutEffect, useRef, useState } from "react";
import {
  BookOpen,
  CheckCircle2,
  CircleDot,
  ExternalLink,
  FileCode2,
  Files,
  FolderGit2,
  GitCommitHorizontal,
  GitMerge,
  GitPullRequest,
  MessageSquareText,
  Play,
  UserRound,
  Workflow,
  type LucideIcon,
} from "lucide-react";
import { closedBy, key, type Activity } from "../../packages/core/index.ts";
import { status } from "./status.ts";

type Point = {
  id: string;
  parent?: string;

  icon: LucideIcon;
  label: string;
  role: string;
  detail: string;
  url?: string;
  state?: string;
};

const kindLabel = (r: Activity) =>
  r.kind === "pr" ? "PR" : r.kind === "issue" ? "Issue" : "Review";
function fileStats(f: Activity["evidence"][number]) {
  return f.additions === undefined || f.deletions === undefined
    ? ""
    : `+${f.additions} −${f.deletions}`;
}

// Link files to the PR diff, not to an arbitrary commit on the branch.
function evidencePoints(item: Activity, zh: boolean) {
  const t = (en: string, cn: string) => (zh ? cn : en);
  const nodes: Point[] = [
    {
      id: "center",
      icon:
        item.kind === "pr"
          ? GitPullRequest
          : item.kind === "issue"
            ? CircleDot
            : MessageSquareText,
      label: kindLabel(item) + " #" + item.number,
      role: status(item.state)[zh ? 2 : 1],
      detail: item.title,
      url: item.url,
      state: item.state,
    },
    {
      id: "repo",
      icon: FolderGit2,
      label: item.repo.split("/").at(-1)!,
      role: t("Repository", "所属仓库"),
      detail: item.repo,
    },
  ];
  const issue = item.issues.find((x) => closedBy(item, x)) ?? item.issues[0];
  if (issue)
    nodes.push({
      id: "issue",
      icon: CircleDot,
      label: "Issue #" + issue.name.split("#").at(-1),
      role: closedBy(item, issue)
        ? t("Closed by PR", "直接关闭")
        : t("Linked issue", "关联问题"),
      detail: issue.name + " · " + issue.title,
      url: issue.url,
      state: issue.state,
    });
  const author = item.actors.find((a) => a.role === "AUTHOR");
  if (author)
    nodes.push({
      id: "author",
      icon: UserRound,
      label: author.name,
      role:
        item.kind === "review"
          ? t("PR author", "PR 作者")
          : t("Author", "作者"),
      detail: "@" + author.name + " · " + key(item),
      url: item.url,
    });
  const merged = item.actors.find((a) => a.role === "MERGED");
  const reviewer = item.actors.find((a) => a.role === "REVIEWED");
  const partner = merged ?? reviewer;
  if (partner)
    nodes.push({
      id: "actor",
      icon: merged ? GitMerge : MessageSquareText,
      label: partner.name,
      role: merged ? t("Merged by", "合并人") : t("Reviewed by", "评审人"),
      detail: "@" + partner.name + " · " + key(item),
      url: item.url,
      state: merged ? "MERGED" : undefined,
    });
  const ev = item.evidence;
  const commit = ev.find((e) => e.type === "commit");
  const check = ev.find((e) => e.check);
  const files = ev.filter((e) => e.type === "change" && e.path);
  if (commit)
    nodes.push({
      id: "commit",
      icon: GitCommitHorizontal,
      label: commit.sha?.slice(0, 8) || commit.label,
      role: t("Commit", "提交"),
      detail: [
        commit.label,
        ...(commit.authors ?? []).map((n) => "@" + n),
      ].join(" · "),
      url: commit.url,
    });
  if (check)
    nodes.push({
      id: "check",
      icon: check.check === "SUCCESS" ? CheckCircle2 : Workflow,
      label: check.check!,
      role: t("CI checks", "CI 检查"),
      detail: check.label,
      url: check.url,
    });
  if (files.length) {
    nodes.push({
      id: "files",
      icon: Files,
      label: String(files.length) + t(" files", " 个文件"),
      role: t("Diff", "文件变更"),
      detail: files.map((e) => e.path).join(" · "),
    });
    files.slice(0, 3).forEach((e, i) =>
      nodes.push({
        id: "file" + i,
        parent: "files",
        icon: FileCode2,
        label: e.path!.split("/").at(-1)!,
        role: fileStats(e),
        detail: e.path!,
        url: e.url,
      }),
    );
  }
  const example = !item.url && item.example;
  if (example) {
    nodes.push(
      {
        id: "example",
        icon: Workflow,
        label: t("Before", "修复前"),
        role: t("Example", "示意"),
        detail: example.before[zh ? 1 : 0],
      },
      {
        id: "result",
        icon: FileCode2,
        label: t("After", "修复后"),
        role: t("Example", "示意"),
        detail: example.after[zh ? 1 : 0],
      },
      {
        id: "test",
        icon: CheckCircle2,
        label: t("Test", "验证方法"),
        role: t("Example", "示意"),
        detail: example.check[zh ? 1 : 0],
      },
    );
  }
  return nodes;
}

// Keep the contribution at the junction. Files belong to the diff, never
// directly to an individual commit. Sparse cases use the same alignment.
function layout(points: Point[], wide: boolean) {
  const branches = wide && points.some((p) => p.parent);
  const [left, center, right] = branches ? [11, 36, 62] : [15, 50, 85];
  const positions: Record<string, number[]> = {
    repo: [left, 50],
    issue: [left, 16],
    author: [left, 84],
    center: [center, 50],
    actor: [center, 84],
    commit: [right, 16],
    files: [right, 50],
    check: [right, 84],
    example: [right, 16],
    result: [right, 50],
    test: [right, 84],
  };
  const files = points.filter((p) => p.parent);
  return points
    .filter((p) => branches || !p.parent)
    .map((p) => {
      const [x, y] = p.parent
        ? [88, 50 + 28 * (files.indexOf(p) - (files.length - 1) / 2)]
        : positions[p.id];
      return { ...p, x, y };
    });
}

export function EvidenceGraph({
  item,
  zh,
  focus,
  select,
}: {
  item: Activity;
  zh: boolean;
  focus: string;
  select: (id: string) => void;
}) {
  const t = (en: string, cn: string) => (zh ? cn : en);
  const container = useRef<HTMLDivElement>(null);
  const [wide, setWide] = useState(false);
  const [preview, peek] = useState("");
  useLayoutEffect(() => peek(""), [item.id]);
  useLayoutEffect(() => {
    const el = container.current!;
    const resize = () => setWide(el.clientWidth >= 680);
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  const points = layout(evidencePoints(item, zh), wide);
  const active =
    points.find((n) => n.id === focus) ??
    points.find((n) => n.id === "files" && focus.startsWith("file")) ??
    points[0];
  const highlighted = points.find((n) => n.id === preview) ?? active;
  const linked = (n: Point) =>
    highlighted.id === "center" ||
    n.id === "center" ||
    n.id === highlighted.id ||
    highlighted.parent === n.id ||
    n.parent === highlighted.id;
  return (
    <div className="evidence-graph">
      <div
        ref={container}
        className="orbits"
        data-branches={points.some((p) => p.parent)}
        role="group"
        aria-label={t("Engineering evidence", "工程证据")}
      >
        <svg
          className="edges"
          viewBox="0 0 1000 700"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          {points.slice(1).map((n) => {
            const parent = points.find((x) => x.id === n.parent) ?? points[0];
            const x = parent.x * 10,
              y = parent.y * 7,
              a = n.x * 10,
              b = n.y * 7;
            const mid = (x + a) / 2;
            const path = `M${x} ${y} C${mid} ${y} ${mid} ${b} ${a} ${b}`;
            const lit =
              highlighted.id === n.id ||
              highlighted.parent === n.id ||
              n.parent === highlighted.id;
            return (
              <g key={n.id}>
                <path data-muted={!linked(n)} d={path} />
                {lit && <path pathLength="1" data-lit="true" d={path} />}
              </g>
            );
          })}
        </svg>
        {points.map((n) => (
          <button
            key={n.id}
            data-node={n.id}
            data-child={!!n.parent}
            data-muted={!linked(n)}
            data-hot={n.id === highlighted.id}
            style={
              {
                left: n.x + "%",
                top: n.y + "%",
                "--tone":
                  n.id === "check" && n.label === "FAILURE"
                    ? "var(--negative)"
                    : n.state
                      ? status(n.state)[0]
                      : "var(--accent)",
              } as React.CSSProperties
            }
            aria-label={n.role + " · " + n.label}
            aria-pressed={active.id === n.id}
            onPointerEnter={(e) => {
              if (e.pointerType === "mouse") peek(n.id);
            }}
            onPointerLeave={() => peek("")}
            onFocus={(e) => {
              if (e.currentTarget.matches(":focus-visible")) peek(n.id);
            }}
            onBlur={() => peek("")}
            onClick={() => select(n.id)}
          >
            <n.icon />
            <span>
              {n.label}
              <small>{n.role}</small>
            </span>
          </button>
        ))}
      </div>
      <div className="graph-note" aria-live="polite">
        <active.icon />
        <div key={active.id}>
          <b>{active.role}</b> {active.detail}
        </div>
        {active.url && (
          <a
            href={active.url}
            rel="noreferrer"
            target="_blank"
            aria-label={t("Open graph source", "查看节点原文")}
          >
            <ExternalLink />
          </a>
        )}
      </div>
    </div>
  );
}

export function GraphDetail({
  focus,
  item,
  zh,
  onPlay,
  onRead,
  disabled,
}: {
  item: Activity;
  zh: boolean;
  focus: string;
  onPlay: () => void;
  onRead: () => void;
  disabled: boolean;
}) {
  const t = (en: string, cn: string) => (zh ? cn : en);
  const files = item.evidence.filter((e) => e.type === "change" && e.path);
  const max = Math.max(
    1,
    ...files.map((e) => (e.additions ?? 0) + (e.deletions ?? 0)),
  );
  const active = evidencePoints(item, zh).find((p) => p.id === focus);
  const state = status(item.state);
  const evidence = item.evidence.filter((e) => e.type !== "change");
  return (
    <div className="graph-detail">
      <div className="row">
        <small>{key(item)}</small>
        <span style={{ color: state[0] }}>{state[zh ? 2 : 1]}</span>
      </div>
      <h2>{item.title}</h2>
      {active && active.id !== "center" ? (
        <p className="selected-fact" key={active.id}>
          <b>{active.role}</b>{" "}
          {active.id === "files" ? active.label : active.detail}
        </p>
      ) : (
        item.issues[0] && <p>{item.issues[0].title}</p>
      )}
      <div className="graph-cta">
        <button className="play with-icon" disabled={disabled} onClick={onPlay}>
          <Play fill="currentColor" />
          {t("Play this case", "播放讲解")}
        </button>
        <button className="with-icon" onClick={onRead}>
          <BookOpen />
          {t("Read case", "阅读案例")}
        </button>
      </div>
      {files.length > 0 && (
        <div className="changes">
          <h3>
            {t("Changed files", "文件变更")} <small>{files.length}</small>
          </h3>
          {files.map((e, i) => (
            <a
              key={i}
              data-related={focus === "file" + i || focus === "files"}
              href={e.url || undefined}
              rel="noreferrer"
              target="_blank"
            >
              <FileCode2 />
              <span>{e.path}</span>
              <code>{fileStats(e)}</code>
              <i aria-hidden="true">
                <i style={{ width: ((e.additions ?? 0) / max) * 100 + "%" }} />
                <i style={{ width: ((e.deletions ?? 0) / max) * 100 + "%" }} />
              </i>
            </a>
          ))}
        </div>
      )}
      {evidence.length > 0 && (
        <div className="graph-sources">
          <h3>{t("Evidence", "关键证据")}</h3>
          {evidence.slice(0, 4).map((e, i) => (
            <a
              key={i}
              data-related={
                !!active?.url && active.url === e.url && focus !== "center"
              }
              href={e.url || undefined}
              target="_blank"
              rel="noreferrer"
            >
              {e.label}
              {e.url && <ExternalLink />}
            </a>
          ))}
        </div>
      )}
    </div>
  );
}
