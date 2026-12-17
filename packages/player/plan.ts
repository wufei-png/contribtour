import { engineeringCase } from "./case.ts";
import type { Activity, Step } from "../core/index.ts";

export type Mode = "brief" | "interview" | "technical";
export function plan(
  rows: Activity[],
  mode: Mode,
  budget: number,
  skip = new Set<string>(),
  preserveOrder = false,
) {
  const candidates = rows.filter((x) => !skip.has(x.id));
  const seen = new Set<string>();
  const first: Activity[] = [],
    rest: Activity[] = [];
  for (const x of candidates) {
    (seen.has(x.repo) ? rest : first).push(x);
    seen.add(x.repo);
  }
  const steps: Step[] = [];
  for (const x of preserveOrder ? candidates : [...first, ...rest]) {
    const all = engineeringCase(x);
    const middle = all.slice(1, -1);
    const body =
      mode === "brief"
        ? []
        : mode === "technical"
          ? middle
          : [
              middle.find((s) => s.scene === "problem"),
              middle.find((s) => s.scene === "change"),
              middle.find((s) => s.scene === "test"),
            ].filter((s): s is Step => !!s);
    const group = [all[0], ...body, all.at(-1)!];
    if (steps.length * 6 + group.length * 6 > budget) continue;
    steps.push(...group);
    if (steps.length * 6 >= budget) break;
  }
  const seconds = Math.min(15, Math.floor(budget / Math.max(1, steps.length)));
  return steps.map<Step>((s, i) => ({ ...s, id: "plan-" + i, seconds }));
}

export function direct(
  rows: Activity[],
  ids: unknown,
  mode: Mode,
  budget: number,
) {
  if (
    !Array.isArray(ids) ||
    !ids.length ||
    ids.length > 5 ||
    new Set(ids).size !== ids.length
  )
    throw Error("Invalid selection");
  const selected = ids.map((id) => {
    const row = rows.find((x) => x.id === id);
    if (!row) throw Error("Out of scope");
    return row;
  });
  const draft = plan(selected, mode, budget, new Set(), true);
  if (!draft.length) throw Error("No complete case fits");
  return draft;
}
