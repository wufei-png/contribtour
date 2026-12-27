import {
  CircleCheck,
  CircleDot,
  GitMerge,
  GitPullRequest,
  GitPullRequestClosed,
  MessageSquareText,
} from "lucide-react";

const icons = {
  merged: GitMerge,
  pr: GitPullRequest,
  declined: GitPullRequestClosed,
  issue: CircleDot,
  resolved: CircleCheck,
  review: MessageSquareText,
};

export function mark({ kind, state }: { kind: string; state: string }) {
  if (kind === "review") return "review";
  if (kind === "issue") return state === "CLOSED" ? "resolved" : "issue";
  return state === "MERGED" ? "merged" : state === "CLOSED" ? "declined" : "pr";
}

export function ActivityIcon({
  item,
  label,
}: {
  item: { kind: string; state: string };
  label?: string;
}) {
  const Icon = icons[mark(item)];
  return (
    <Icon
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    />
  );
}

// The imperative chart reuses the same Lucide artwork without mounting React per row.
export function ChartSymbols() {
  return (
    <svg
      width="0"
      height="0"
      aria-hidden="true"
      style={{ position: "absolute" }}
    >
      <defs>
        {Object.entries(icons).map(([id, Icon]) => (
          <Icon key={id} id={"ct-" + id} size={16} />
        ))}
      </defs>
    </svg>
  );
}
