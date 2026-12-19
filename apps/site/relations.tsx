import { status } from "./status.ts";
import React from "react";
import { key, type Activity } from "../../packages/core/index.ts";

// Only public event roles contribute edges. Never infer people from a topic or author count.
export function Network({
  rows,
  user,
  pick,
  focus,
  zh,
}: {
  rows: Activity[];
  user: string;
  pick: (id: string) => void;
  focus: (actor: string) => void;
  zh: boolean;
}) {
  const accounts = new Map<string, Set<Activity>>();
  const unique = new Map<string, Activity>();
  for (const r of rows)
    if (!unique.has(key(r)) || r.kind === "pr") unique.set(key(r), r);
  for (const r of unique.values())
    for (const a of r.actors) {
      if (a.name === user || a.bot) continue;
      const links = accounts.get(a.name) || new Set<Activity>();
      links.add(r);
      accounts.set(a.name, links);
    }
  const people = [...accounts]
    .sort((a, b) => b[1].size - a[1].size)
    .slice(0, 6);
  const items = [
    ...new Set(people.flatMap(([, v]) => [...v].slice(0, 3))),
  ].slice(0, 8);
  const y = (idx: number, n: number) => 200 + (idx - (n - 1) / 2) * 46;
  if (!items.length)
    return (
      <p>
        {zh
          ? "当前条件下没有公开的协作记录。"
          : "No shared activity in this selection."}
      </p>
    );
  return (
    <svg
      className="people"
      viewBox="0 0 620 400"
      aria-label={zh ? "按账号查看公开活动" : "Public roles by account"}
    >
      {people.map(([name, links], i) =>
        items.map(
          (r, j) =>
            links.has(r) && (
              <path
                key={name + r.id}
                d={
                  "M 202 " +
                  y(i, people.length) +
                  " C 280 " +
                  y(i, people.length) +
                  " 290 " +
                  y(j, items.length) +
                  " 380 " +
                  y(j, items.length)
                }
                fill="none"
                stroke="var(--line)"
                strokeWidth="2"
              />
            ),
        ),
      )}
      {people.map(([name], i) => (
        <g
          key={name}
          transform={"translate(20 " + y(i, people.length) + ")"}
          tabIndex={0}
          role="button"
          onClick={() => focus(name)}
          onKeyDown={(e) => e.key === "Enter" && focus(name)}
        >
          <rect width={182} height={34} y={-17} rx="9" fill="var(--tint)" />
          <text x={10} y={5}>
            @{name.slice(0, 18)}
          </text>
        </g>
      ))}
      {items.map((r, k) => (
        <g
          key={r.id}
          aria-label={key(r) + " · " + r.kind}
          tabIndex={0}
          role="button"
          transform={"translate(380 " + y(k, items.length) + ")"}
          onClick={() => pick(r.id)}
          onKeyDown={(e) => e.key === "Enter" && pick(r.id)}
        >
          <rect
            width={225}
            height={34}
            y={-17}
            rx="9"
            fill="var(--surface)"
            stroke={status(r.state)[0]}
          />
          <text x={10} y={5}>
            {r.repo.split("/")[1].slice(0, 14)} #{r.number} · {r.kind}
          </text>
        </g>
      ))}
    </svg>
  );
}
