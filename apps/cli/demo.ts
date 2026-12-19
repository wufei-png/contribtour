import { readingTime } from "../../packages/player/guide.ts";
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
// Illustrative inputs only. Never attached to a GitHub record.
const scenarios: NonNullable<Activity["example"]>[] = [
  {
    diagram: "stream",
    input: [
      "Receive messages A and B, then lose the connection",
      "收到消息 A、B 后断网",
    ],
    before: ["A → B → normal end", "A → B → 正常结束"],
    after: ["A → B → ConnectionClosed", "A → B → 抛出 ConnectionClosed"],
    risk: [
      "The caller may treat an incomplete stream as complete.",
      "调用方可能误以为数据已收齐。",
    ],
    check: [
      "Disconnect before C and inspect the error at the caller.",
      "在消息 C 到达前断网，检查调用方收到的错误。",
    ],
  },
  {
    diagram: "slides",
    input: [
      "Select slides 2–4 from five slides",
      "共 5 页，只导出第 2 至 4 页",
    ],
    before: [
      "Notes from slides 1 and 5 can leak into the export.",
      "导出文件可能带上第 1、5 页的备注。",
    ],
    after: ["Only notes 2, 3 and 4 remain.", "只保留第 2、3、4 页的备注。"],
    risk: [
      "Unselected speaker notes become visible.",
      "未选中的演讲备注会被看到。",
    ],
    check: [
      "Inspect all three pages and search for the excluded notes.",
      "核对导出页数，再搜索被排除的备注。",
    ],
  },
  {
    diagram: "padding",
    input: [
      "Three losses: 1, 2, 3. Pad with a copy of 3.",
      "三条损失值为 1、2、3，补齐时复制 3。",
    ],
    before: ["(1 + 2 + 3 + 3) / 4 = 2.25", "(1 + 2 + 3 + 3) ÷ 4 = 2.25"],
    after: ["(1 + 2 + 3) / 3 = 2", "(1 + 2 + 3) ÷ 3 = 2"],
    risk: [
      "The last sample receives double weight.",
      "最后一条样本被计算了两次。",
    ],
    check: [
      "Compare the masked mean on two and four workers.",
      "分别用 2 个和 4 个进程核对屏蔽后的均值。",
    ],
  },
  {
    diagram: "retry",
    input: [
      "Attempt one stops at “Hel”. The retry returns “Hello”.",
      "第一次只收到 Hel，重试收到 Hello。",
    ],
    before: [
      "Both Hel and Hello may be replayed.",
      "恢复时可能同时出现 Hel 和 Hello。",
    ],
    after: ["Hello × 1", "只恢复一次 Hello"],
    risk: [
      "A partial response appears as a second reply.",
      "不完整的内容被当作另一条回复。",
    ],
    check: [
      "Restart and count completed replies.",
      "重启后统计恢复的完整回复。",
    ],
  },
  {
    diagram: "cancel",
    input: ["Cancel inside the installation callback", "在安装回调中取消操作"],
    before: ["The write stage still starts.", "取消后仍进入写入阶段。"],
    after: ["Stop before the first write.", "首次写入前就停止。"],
    risk: [
      "A cancelled install can leave changed files.",
      "取消操作后仍可能留下文件改动。",
    ],
    check: [
      "Compare the lockfile before and after cancellation.",
      "比较取消操作前后的锁文件。",
    ],
  },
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
      items.push({ ...base, example: scenarios[j] });
      tours.push({
        id,
        version: 1,
        title,
        titleZh: zh,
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
        ].map((s) => ({ ...s, ref: id, seconds: readingTime(s.text, s.zh) })),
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
