import type { Activity, Tour } from "../../packages/core/index.ts";
const examples = [
  [
    "relay/river",
    "Surface lost connections",
    "暴露连接中断",
    "A stream ended silently when the server disconnected.",
    "服务器断开时，事件流会静默结束。",
    "Report the disconnect inside the subscription loop.",
    "让订阅循环直接报告断开错误。",
    "A simulated disconnect now raises ConnectionClosed.",
    "模拟断线时收到 ConnectionClosed。",
  ],
  [
    "ink/deck",
    "Export just the selected slides",
    "仅导出选中的幻灯片",
    "Hidden slides leaked speaker notes into the deck.",
    "未选择的幻灯片仍会导出备注。",
    "Filter pages before collecting speaker notes.",
    "在收集备注前过滤页面。",
    "Selecting pages 2–4 exports three pages.",
    "选择第 2 至 4 页时恰好导出三页。",
  ],
  [
    "terra/seed",
    "Count every sample once",
    "每个样本只计一次",
    "Padding changed evaluation loss across workers.",
    "不同进程数导致填充数据影响损失。",
    "Mask duplicate rows during distributed evaluation.",
    "分布式评估时屏蔽补齐的重复行。",
    "Two and four workers report the same loss.",
    "使用两个或四个进程时损失一致。",
  ],
  [
    "relay/orbit",
    "Keep the successful reply on retry",
    "重试后保留成功回复",
    "Retries could restore partial messages.",
    "重试后可能恢复不完整信息。",
    "Only replay completed stream attempts.",
    "仅重放完整的流式回复。",
    "The restart fixture returns the final message once.",
    "重启测试只返回一次最终回复。",
  ],
  [
    "grove/cli",
    "Stop an install on cancellation",
    "取消时停止安装",
    "A canceled operation still wrote files.",
    "取消后仍然写入文件。",
    "Check cancellation before installing.",
    "安装前检查取消信号。",
    "The lockfile stays unchanged.",
    "锁文件保持不变。",
  ],
];
export function demo() {
  const items: Activity[] = [],
    tours: Tour[] = [];
  examples.forEach(
    (
      [repo, title, zh, problem, problemZh, change, changeZh, test, testZh],
      j,
    ) => {
      const number = 101 + j * 10,
        id = "pr" + number,
        name = repo + "#" + (number - 1);
      const base: Activity = {
        repo,
        number,
        id,
        title,
        kind: "pr",
        state: "MERGED",
        date: "2026-11-" + (28 - j),
        url: "",
        topic: [
          "Reliability",
          "Developer tools",
          "ML systems",
          "Reliability",
          "Developer tools",
        ][j],
        issues: [
          {
            name,
            title: problem,
            url: "",
            other: j !== 1,
            direct: j !== 2,
            state: j === 2 ? "OPEN" : "CLOSED",
          },
        ],
        actors: [
          { name: "alex", role: "AUTHOR", bot: false },
          {
            name: ["kai", "mina", "lou", "kai", "mina"][j],
            role: "REVIEWED",
            bot: false,
          },
        ],
        evidence: [
          { label: change, url: "" },
          { label: test, url: "" },
        ],
      };
      items.push(base);
      tours.push({
        id,
        version: 1,
        title,
        steps: [
          { id: "problem", text: problem, zh: problemZh },
          { id: "change", text: change, zh: changeZh },
          { id: "test", text: test, zh: testZh },
          {
            id: "result",
            text:
              j === 2
                ? "Merged. The issue is still open."
                : "Merged. The linked issue was closed.",
            zh:
              j === 2 ? "已合并，关联问题仍开放。" : "已合并，关联问题已关闭。",
          },
        ].map((s) => ({ ...s, ref: id, seconds: 9 })),
      });
      [
        "Document a minimal example",
        "Avoid duplicate work",
        "Check empty input",
        "Improve the diagnostics",
        "Clarify the API contract",
        "Handle a missing file",
      ]
        .slice(0, 6 - j)
        .forEach((t, k) =>
          items.push({
            ...base,
            title: t,
            id: id + "-" + k,
            number: number + k + 1,
            kind: k === 2 ? "issue" : k === 3 ? "review" : "pr",
            state: [
              "MERGED",
              "OPEN",
              "CLOSED",
              "COMMENTED",
              "MERGED",
              "CLOSED",
            ][k],
            issues: [],
            actors: [],
            evidence: [],
          }),
        );
    },
  );
  for (const row of items) {
    if (row.kind === "review") continue;
    row.transitions = [];
    if (row.state === "MERGED" || row.state === "CLOSED") {
      const at = new Date(Date.parse(row.date) + 86400000).toISOString();
      row.transitions.push({ at, state: row.state });
    }
  }
  return { user: "alex", items, tours, partial: [] };
}
