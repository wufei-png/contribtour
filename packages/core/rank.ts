import { key, matches, type Activity } from "./index.ts";
// Always restrict the caller's candidate set before ranking.
export function rank(rows: Activity[], question: string) {
  const words =
    question.toLowerCase().match(/#?\d+|[a-z]{3,}|流式|断开|断线/gu) || [];
  const weight = (x: Activity) => {
    let score = matches(x, question) ? 10 : 0;
    const terms = new Set(
      (key(x) + " " + x.title).toLowerCase().match(/[a-z0-9]+/g),
    );
    for (const word of words) {
      if (word === "#" + x.number) score += 20;
      if (terms.has(word)) score += 3;
      else if (
        ["stream", "流式", "断开", "断线"].includes(word) &&
        matches(x, word)
      )
        score += 2;
    }
    return score;
  };
  return rows
    .map((x) => ({ x, score: weight(x) }))
    .sort((a, b) => b.score - a.score)
    .map((r) => r.x);
}
