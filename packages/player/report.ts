import { sentences } from "./claims.ts";
import { key, type Activity, type Tour } from "../core/index.ts";
import { outdated } from "./index.ts";

function literal(text: string) {
  return text
    .replace(/[\r\n]+/g, " ")
    .replace(/[\\\x60*_<>{}\[\]#!|]/g, "\\$&");
}

export function report(
  tour: Tour,
  lookup: (id: string) => Activity | undefined,
  zh: boolean,
  at: string,
) {
  const body = tour.steps.map((step) => {
    const item = lookup(step.ref);
    if (!item || outdated(step, item))
      return zh
        ? "- 依据已变化或不可见，已省略旧结论。"
        : "- Evidence changed or unavailable. Prior claim omitted.";
    const lang = zh && step.zh ? "zh" : "text";
    if (step.anchors?.some((a) => a.lang === lang))
      return sentences(step[lang] || "")
        .map((text, index) => {
          const a = step.anchors?.find(
            (x) => x.lang === lang && x.index === index,
          );
          return (
            "- " +
            literal(text) +
            " — " +
            literal(key(item)) +
            " · " +
            (a?.kind || "unknown") +
            (a?.url ? " <" + a.url + ">" : "")
          );
        })
        .join("\n");
    const links = [
      ...new Set([step.source || item.url, ...(step.citations || [])]),
    ].filter(Boolean);
    return (
      "- " +
      literal((zh && step.zh) || step.text) +
      " — " +
      literal(key(item)) +
      " · " +
      (step.provenance || "author") +
      " " +
      links.map((url) => "<" + url + ">").join(" ")
    );
  });
  return [
    "# " + literal(tour.title),
    "v" + tour.version + " · " + at,
    ...body,
  ].join("\n\n");
}
