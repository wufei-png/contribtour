import React from "react";
import type { Step, Activity } from "../core/index.ts";
import { sentences, sources, type Anchor } from "./claims.ts";
import { expectations, conflict } from "./index.ts";
export function Claims({
  step,
  item,
  zh,
  patch,
  stale = false,
}: {
  step: Step;
  item: Activity;
  zh: boolean;
  patch?: (p: Partial<Step>) => void;
  stale?: boolean;
}) {
  const t = (en: string, cn: string) => (zh ? cn : en);
  const labels = {
    source: t("Source", "有来源"),
    analysis: t("Interpretation", "分析"),
    unknown: t("Unverified", "未核实"),
  };
  const checks = zh
    ? ["已合并", "直接关闭", "CI 通过", "版本包含"]
    : ["Merged", "Direct closure", "CI passed", "Release ancestry"];
  const lang = zh && step.zh ? "zh" : "text";
  const rows = sentences(step[lang] || "");
  const links = sources(item);
  if (!rows.length || (!patch && !step.anchors?.length)) return null;
  return (
    <details className="claims">
      <summary>
        {t("Sentence evidence", "逐句证据")} ·{" "}
        {step.anchors?.filter((a) => a.lang === lang && a.url).length || 0}/
        {rows.length}
      </summary>
      <small>
        {lang === "zh" ? "中文" : "Primary"} ·{" "}
        {t(
          "A link alone does not verify prose. Checks apply only to the selected status.",
          "链接仅供复核，程序只核验选定状态。",
        )}
      </small>
      {rows.map((text, index) => {
        const a = step.anchors?.find(
          (x) => x.index === index && x.lang === lang,
        );
        const edit = (change: Partial<Anchor>) =>
          patch?.({
            anchors: [
              ...(step.anchors || []).filter((x) => x !== a),
              { lang, index, text, url: "", kind: "unknown", ...a, ...change },
            ],
          });
        const failed =
          a?.expectation &&
          conflict({ ...step, anchors: [a], expectation: undefined }, item);
        return (
          <div key={index}>
            <p>
              {index + 1}. {text}
            </p>
            {patch ? (
              <>
                <select
                  aria-label={
                    t("Sentence source", "句子来源") + " " + (index + 1)
                  }
                  value={a?.url || ""}
                  onChange={(e) =>
                    edit({
                      url: e.target.value,
                      kind: e.target.value ? "source" : "unknown",
                      expectation: undefined,
                    })
                  }
                >
                  <option value="">{labels.unknown}</option>
                  {[...links].map(([u, label]) => (
                    <option key={u} value={u}>
                      {label}
                    </option>
                  ))}
                </select>
                {a?.url && (
                  <>
                    <select
                      aria-label={t("Evidence type", "证据类型")}
                      value={a.kind}
                      onChange={(e) =>
                        edit({
                          kind: e.target.value as Anchor["kind"],
                          expectation: undefined,
                        })
                      }
                    >
                      {Object.entries(labels).map(([k, v]) => (
                        <option key={k} value={k}>
                          {v}
                        </option>
                      ))}
                    </select>
                    {a.kind === "source" && (
                      <select
                        aria-label={t("Check status", "核验状态")}
                        value={a.expectation || ""}
                        onChange={(e) =>
                          edit({
                            expectation: (e.target.value ||
                              undefined) as Anchor["expectation"],
                          })
                        }
                      >
                        <option value="">
                          {t("No status claim", "无状态断言")}
                        </option>
                        {expectations.map((k, i) => (
                          <option key={k} value={k}>
                            {checks[i]}
                          </option>
                        ))}
                      </select>
                    )}
                  </>
                )}
              </>
            ) : (
              <small>{labels[a?.kind || "unknown"]}</small>
            )}
            {a?.url && links.has(a.url) && (
              <>
                {" "}
                ·{" "}
                <a href={a.url} rel="noreferrer" target="_blank">
                  {links.get(a.url)} ↗
                </a>
              </>
            )}
            {a?.expectation && (
              <small>
                {" "}
                · {checks[expectations.indexOf(a.expectation)]} ·{" "}
                {failed
                  ? t("Conflict", "冲突")
                  : stale
                    ? t("Recheck", "需复核")
                    : t("Status matches", "状态相符")}
              </small>
            )}
          </div>
        );
      })}
    </details>
  );
}
