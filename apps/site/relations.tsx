import { status } from "./status.ts";
import React from "react";
import { key, type Activity } from "../../packages/core/index.ts";

// Only public event roles contribute edges. Never infer people from a topic or author count.
export function Network({
  rows,
  user,
  selected,
  pick,
  focus,
  zh,
}: {
  rows: Activity[];
  user: string;
  selected: string;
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
  // Give every visible account an edge before filling the remaining slots.
  const items = [
    ...new Set(
      people
        .flatMap(([, links]) => [...links].slice(0, 1))
        .concat(people.flatMap(([, links]) => [...links].slice(1, 4))),
    ),
  ].slice(0, 8);
  // Order records near their connected accounts to reduce edge crossings.
  function center(r: Activity) {
    const indices = people.flatMap(([, links], i) => (links.has(r) ? [i] : []));
    return indices.reduce((sum, i) => sum + i, 0) / indices.length;
  }
  items.sort((a, b) => center(a) - center(b));
  const [hot, setHot] = React.useState("");
  if (!items.length)
    return (
      <p className="empty">
        {zh
          ? "当前条件下没有公开的协作记录。"
          : "No shared activity in this selection."}
      </p>
    );
  const roles: Record<string, string> = zh
    ? {
        AUTHOR: "作者",
        DISCUSSION: "讨论",
        COMMIT: "提交",
        MERGED: "合并",
        APPROVED: "批准",
        COMMENTED: "评审评论",
        CODE_COMMENT: "代码评论",
        CHANGES_REQUESTED: "请求修改",
        DISMISSED: "撤回评审",
      }
    : {};
  const role = (name: string, r: Activity) =>
    [
      ...new Set(
        r.actors
          .filter((a) => a.name === name)
          .map(
            (a) => roles[a.role] || a.role.toLowerCase().replaceAll("_", " "),
          ),
      ),
    ].join(" · ");
  const events = (id: string) => ({
    onMouseEnter: () => setHot(id),
    onMouseLeave: () => setHot(""),
    onFocus: () => setHot(id),
    onBlur: () => setHot(""),
  });
  const y = (i: number, n: number) =>
    50 + ((i - (n - 1) / 2) * 100) / Math.max(n, 5);
  function actor(name: string, links: Set<Activity>, i: number) {
    return (
      <button
        className="account"
        key={name}
        {...events(name)}
        title={"@" + name}
        style={{ top: y(i, people.length) + "%" }}
        data-dim={
          !!hot && hot !== name && ![...links].some((r) => hot === r.id)
        }
        onClick={() => focus(name)}
      >
        <span>@{name}</span>
        <small>{links.size}</small>
      </button>
    );
  }
  function record(r: Activity, i: number, who?: string) {
    const linked = people.filter(([, links]) => links.has(r));
    const name =
      who || linked.find(([name]) => name === hot)?.[0] || linked[0][0];
    return (
      <button
        key={r.id}
        className="connection"
        aria-current={selected === r.id}
        {...events(r.id)}
        style={{ top: y(i, items.length) + "%" }}
        data-dim={!!hot && r.id !== hot && !linked.some(([n]) => n === hot)}
        aria-label={key(r) + " · " + r.kind + " · " + r.title}
        title={r.title}
        onClick={() => pick(r.id)}
      >
        <i style={{ background: status(r.state)[0] }} />
        <span>
          {r.repo.split("/")[1]} #{r.number}
        </span>
        <small>
          {!who && linked.length > 1 && !linked.some(([n]) => n === hot)
            ? linked.length + (zh ? " 个账号" : " accounts")
            : role(name, r)}
        </small>
      </button>
    );
  }
  return (
    <div
      className="people"
      role="group"
      aria-label={zh ? "按账号查看公开活动" : "Public roles by account"}
    >
      <div className="connections">
        <svg
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          {people.map(([name, links], i) =>
            items.map((r, j) => {
              const a = y(i, people.length),
                b = y(j, items.length);
              return (
                links.has(r) && (
                  <path
                    key={name + r.id}
                    d={`M32 ${a} C44 ${a} 44 ${b} 56 ${b}`}
                    vectorEffect="non-scaling-stroke"
                    data-hot={hot === name || hot === r.id}
                  />
                )
              );
            }),
          )}
        </svg>
        {people.map(([name, links], i) => actor(name, links, i))}
        {items.map((r, i) => record(r, i))}
      </div>
      <div className="connection-list">
        {people.map(([name, links], i) => (
          <div key={name}>
            {actor(name, links, i)}
            {items
              .filter((r) => links.has(r))
              .map((r, j) => record(r, j, name))}
          </div>
        ))}
      </div>
    </div>
  );
}
