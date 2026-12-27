// One palette across charts and list badges. A review is never a closed PR.
export const palette = {
  MERGED: ["#137155", "Merged", "已合并"],
  OPEN: ["#315e92", "Open", "开放中"],
  CLOSED: ["#845277", "Closed", "已关闭"],
  APPROVED: ["#137155", "Approved", "已批准"],
  CHANGES_REQUESTED: ["#895111", "Changes requested", "要求修改"],
  COMMENTED: ["#52675b", "Commented", "已评论"],
  DISMISSED: ["#845277", "Dismissed", "已撤销"],
  PENDING: ["#315e92", "Pending", "待提交"],
  UNKNOWN: ["#52675b", "Other", "其他"],
} as const;
export function status(state: string) {
  return Object.hasOwn(palette, state)
    ? palette[state as keyof typeof palette]
    : palette.UNKNOWN;
}
export function describe(
  item: {
    kind: string;
    state: string;
    repo: string;
    number: number;
    title: string;
  },
  zh: boolean,
) {
  const kind = kindName(item.kind, zh);
  return [
    kind + " · " + stateName(item.state, zh),
    item.repo + "#" + item.number,
    item.title,
  ].join(" · ");
}

export function kindName(kind: string, zh: boolean) {
  if (kind === "review") return zh ? "评审" : "Review";
  return kind === "issue" ? "Issue" : "PR";
}
export function stateName(state: string, zh: boolean) {
  const desc = status(state);
  return desc === palette.UNKNOWN ? state : desc[zh ? 2 : 1];
}
