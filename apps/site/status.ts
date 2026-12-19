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
  const kind =
    item.kind === "review"
      ? zh
        ? "评审"
        : "Review"
      : item.kind === "issue"
        ? "Issue"
        : "PR";
  const desc = status(item.state);
  return [
    kind + " · " + (desc === palette.UNKNOWN ? item.state : desc[zh ? 2 : 1]),
    item.repo + "#" + item.number,
    item.title,
  ].join(" · ");
}
