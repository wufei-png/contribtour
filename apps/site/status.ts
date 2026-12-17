// One palette across charts and list badges. A review is never a closed PR.
export const palette = {
  MERGED: ["#67d9bd", "Merged", "已合并"],
  OPEN: ["#78baff", "Open", "开放中"],
  CLOSED: ["#c19dba", "Closed", "已关闭"],
  APPROVED: ["#67d9bd", "Approved", "已批准"],
  CHANGES_REQUESTED: ["#e8b875", "Changes requested", "要求修改"],
  COMMENTED: ["#a6b3c4", "Commented", "已评论"],
  DISMISSED: ["#c19dba", "Dismissed", "已撤销"],
  PENDING: ["#78baff", "Pending", "待提交"],
  UNKNOWN: ["#a6b3c4", "Other", "其他"],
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
