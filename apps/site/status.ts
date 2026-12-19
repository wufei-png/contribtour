// One palette across charts and list badges. A review is never a closed PR.
export const palette = {
  MERGED: ["#87c7a1", "Merged", "已合并"],
  OPEN: ["#91b9ec", "Open", "开放中"],
  CLOSED: ["#c2a6cb", "Closed", "已关闭"],
  APPROVED: ["#87c7a1", "Approved", "已批准"],
  CHANGES_REQUESTED: ["#ddbd88", "Changes requested", "要求修改"],
  COMMENTED: ["#a3a3a3", "Commented", "已评论"],
  DISMISSED: ["#c2a6cb", "Dismissed", "已撤销"],
  PENDING: ["#91b9ec", "Pending", "待提交"],
  UNKNOWN: ["#a3a3a3", "Other", "其他"],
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
