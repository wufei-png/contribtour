import { mark } from "./activity-icons.tsx";
import { canvasTheme } from "./appearance.ts";
import { status, describe, kindName, stateName } from "./status.ts";
function library(name, file, github, hint) {
  let ready;
  return {
    name,
    hint,
    url: "https://github.com/" + github,
    load() {
      return (ready ??= new Promise((resolve, reject) => {
        const script = document.createElement("script");
        script.onload = resolve;
        script.onerror = (e) => {
          ready = undefined;
          script.remove();
          reject(e);
        };
        script.src = "vendor/" + file + ".min.js";
        document.head.append(script);
      }));
    },
  };
}
export const engines = {
  map: library(
    "Cytoscape.js",
    "cytoscape",
    "cytoscape/cytoscape.js",
    "拖动画布 · 滚轮缩放 · 点击节点聚焦 · 粗线表示关闭关联",
  ),
  space: library(
    "3d-force-graph",
    "3d-force-graph",
    "vasturiano/3d-force-graph",
    "拖动旋转 · 滚轮缩放 · 点击星点聚焦 · 粗线表示关闭关联",
  ),
  sun: library(
    "Apache ECharts",
    "echarts",
    "apache/echarts",
    "内圈分组 · 外圈状态 · 列表查看详情",
  ),
};
const chinese = () => document.documentElement.lang.startsWith("zh");
const tau = 2 * Math.PI;
const motion = matchMedia("(prefers-reduced-motion: reduce)");
let tip;
function tooltip(text, x, y) {
  tip.hidden = !text;
  if (!text) return;
  tip.textContent = text;
  tip.style.left =
    Math.max(
      0,
      Math.min(x + 12, tip.parentNode.clientWidth - tip.offsetWidth - 8),
    ) + "px";
  tip.style.top =
    Math.max(
      0,
      Math.min(y + 12, tip.parentNode.clientHeight - tip.offsetHeight - 8),
    ) + "px";
}

// Pack repository clusters along a spiral. Reserve space for all their leaf nodes.
function pack(groups, aspect) {
  const hubs = [];
  const stretch = Math.min(1.6, Math.max(0.68, aspect));
  for (const [id, rows] of groups) {
    const radius = 15 + 13 * Math.sqrt(rows.length);
    for (let step = 0; ; step++) {
      const angle = step * 2.39996 + 0.37;
      const dist = 6 * Math.sqrt(step);
      const x = Math.cos(angle) * dist * stretch,
        y = Math.sin(angle) * dist;
      if (Math.hypot(x, y) < radius + 45) continue;
      if (
        hubs.some((h) => Math.hypot(h.x - x, h.y - y) < radius + h.radius + 5)
      )
        continue;
      hubs.push({ id, x, y, radius });
      break;
    }
  }
  return hubs;
}
// Distribute clusters on a sphere so rotation reveals repositories at different depths.
function sphere(groups) {
  return groups.map(([, rows], i) => {
    const y = 1 - 2 * ((i * 0.61803399 + 0.34) % 1);
    const angle = i * 2.924 + 0.85;
    const radius = 166 + Math.sqrt(rows.length) * 15;
    const equator = Math.sqrt(1 - y * y);
    return {
      x: radius * equator * Math.cos(angle),
      y: radius * y,
      z: radius * equator * Math.sin(angle),
    };
  });
}
function network(groups, repo, selected, aspect, space, theme, aggregate) {
  // Keep repository labels legible even when one repository has hundreds of events.
  const compact = aspect < 1.12;
  const hubs = aggregate
    ? groups.map((_, i) => {
        if (compact && groups.length > 6) {
          const row =
            Math.floor(i / 2) - (Math.ceil(groups.length / 2) - 1) / 2;
          return {
            x: (i % 2 ? 1 : -1) * (119 - Math.abs(row) * 10),
            y: row * 74 + Math.sign(row) * 26,
          };
        }
        const angle = (i / groups.length) * tau - Math.PI / 2;
        const radius = compact || i % 2 === 0 ? 1 : 0.78;
        return {
          x: Math.cos(angle) * radius * (compact ? 133 : 235),
          y: Math.sin(angle) * radius * 177,
        };
      })
    : repo
      ? [{ x: 0, y: 0, z: 0 }]
      : space
        ? sphere(groups)
        : pack(groups, aspect);
  const nodes = [],
    links = [];
  const parents = new Map();
  const pairs = [];
  const ids = new Set(groups.flatMap(([, rows]) => rows.map((i) => i.id)));
  if (!repo)
    nodes.push({
      id: "author",
      x: 0,
      y: 0,
      z: 0,
      size: 27,
      label: document.body.dataset.user,
      type: "author",
      info: "",
    });
  groups.forEach(([id, rows], index) => {
    const { x, y, z = 0 } = hubs[index];
    const name = id.split("/")[1];
    const size = repo
      ? 30
      : aggregate
        ? Math.min(30, 12 + Math.sqrt(rows.length) * 1.6)
        : 8 + Math.sqrt(rows.length) * 2.7;
    nodes.push({
      id,
      x,
      y,
      z,
      size,
      type: "repo",
      label: aggregate
        ? (name.length > 16 ? name.slice(0, 15) + "…" : name) +
          " · " +
          rows.length
        : repo || index < 12
          ? name
          : "",
      info: id + " · " + rows.length,
    });
    if (!repo) links.push({ source: "author", target: id, main: true });
    if (aggregate) {
      for (const row of rows) parents.set(row.id, id);
      return;
    }
    // Place connected pairs next to each other in the focused view.
    const sorted = [];
    for (const item of rows) {
      if (sorted.includes(item)) continue;
      sorted.push(item);
      if (repo)
        sorted.push(
          ...rows.filter(
            (r) =>
              (item.targets.includes(r.id) || r.targets.includes(item.id)) &&
              !sorted.includes(r),
          ),
        );
    }
    sorted.forEach((item, j) => {
      const a = repo
        ? (j * tau) / rows.length - Math.PI / 2
        : j * 2.39996 + index;
      const r = repo ? 172 : 16 + 11.5 * Math.sqrt(j + 1);
      nodes.push({
        id: item.id,
        x: x + r * Math.cos(a),
        y: y + r * Math.sin(a),
        z: z + (repo ? 60 : 32) * Math.sin(j * 2.3),
        size: repo ? 14 : 8,
        type: item.kind,
        state: item.state,
        info: describe(item, chinese()),
        number: item.number,
        label: repo ? "#" + item.number : "",
      });
      links.push({ source: id, target: item.id });
      for (const target of item.targets || []) {
        if (!ids.has(target)) continue;
        links.push({ source: item.id, target, pair: true });
        pairs.push([item.id, target]);
      }
    });
  });
  function select(id) {
    if (id && !ids.has(id)) return false;
    const active = new Set([id, parents.get(id)]);
    for (const [a, b] of pairs) {
      if (a === id) active.add(b);
      if (b === id) active.add(a);
    }
    for (const node of nodes) {
      if (space && !repo && node.number)
        node.label = node.id === id ? "#" + node.number : "";
      node.active = active.has(node.id);
      node.color =
        node.type === "author"
          ? theme.ink
          : node.type === "repo"
            ? node.active
              ? theme.accent
              : theme.soft
            : status(node.state)[0];
    }
    return true;
  }
  select(selected);
  return { nodes, links, aggregate, select };
}

function mapChart(mount, graph, pick, repo, theme, camera) {
  const cy = window.cytoscape({
    container: mount,
    minZoom: 0.08,
    maxZoom: 6,
    userPanningEnabled: true,
    autoungrabify: true,
    boxSelectionEnabled: false,
    elements: [
      ...graph.nodes.map((n) => ({
        data: n,
        position: { x: n.x, y: n.y },
        classes: n.active ? "active" : "",
      })),
      ...graph.links.map((l) => ({
        data: l,
        classes: l.pair ? "pair" : l.main ? "main" : "",
      })),
    ],
    layout: { name: "preset", padding: 36 },
    style: [
      {
        selector: "node",
        style: {
          width: "data(size)",
          height: "data(size)",
          "background-color": "data(color)",
          label: "data(label)",
          color: theme.ink,
          "font-family": theme.font,
          "font-size": graph.aggregate ? 15 : repo ? 11 : 14,
          "font-weight": 500,
          "text-outline-color": theme.paper,
          "text-outline-width": 2,
          "text-margin-y": -5,
          "overlay-padding": 4,
          "overlay-color": "data(color)",
          "overlay-opacity": 0.035,
        },
      },
      {
        selector: 'node[type="issue"]',
        style: { shape: "diamond", width: 13, height: 13 },
      },
      { selector: 'node[type="review"]', style: { shape: "rectangle" } },
      {
        selector: 'node[type="repo"]',
        style: {
          shape: "hexagon",
          "border-color": theme.rule,
          "border-width": 1.5,
          "overlay-padding": 7,
          "overlay-opacity": 0.13,
        },
      },
      {
        selector: 'node[type="author"]',
        style: {
          "overlay-padding": 12,
          "overlay-opacity": 0.16,
          "font-size": 17,
        },
      },
      {
        selector: "edge",
        style: {
          width: 1.25,
          "line-color": theme.line,
          opacity: 0.66,
          "curve-style": "straight",
        },
      },
      {
        selector: "edge.main",
        style: { width: 1, "line-color": theme.soft, opacity: 0.32 },
      },
      {
        selector: "edge.pair",
        style: {
          width: 2.4,
          "line-color": theme.accent,
          opacity: 1,
          "curve-style": "bezier",
        },
      },
      { selector: ".fade", style: { opacity: 0.13 } },
      {
        selector: "node.active, node.hot",
        style: {
          "border-width": 3,
          "border-color": theme.surface,
          "overlay-opacity": 0.4,
          "z-index": 5,
        },
      },
    ],
  });
  let size;
  const fit = () => {
    const next = [mount.clientWidth, mount.clientHeight].join("/");
    if (size === next) return;
    size = next;
    if (camera.size === size) {
      cy.viewport(camera.viewport);
      return;
    }
    cy.resize();
    cy.fit(undefined, graph.aggregate ? 12 : repo ? 48 : 26);
    if (cy.zoom() > 1.65) {
      cy.zoom(1.65);
      cy.center();
    }
  };
  fit();
  const observer = new ResizeObserver(fit);
  observer.observe(mount);
  cy.on("tap", "node", (e) => pick(e.target.id()));
  cy.on("mouseover", "node", (e) => {
    const node = e.target;
    const pos = node.renderedPosition();
    tooltip(node.data("info"), pos.x, pos.y);
    mount.style.cursor = "pointer";
    cy.batch(() => {
      cy.elements().difference(node.closedNeighborhood()).addClass("fade");
      node.addClass("hot");
    });
  });
  cy.on("mouseout drag pan zoom", () => {
    tooltip();
    mount.style.cursor = "";
    cy.elements(".fade, .hot").removeClass("fade hot");
  });
  return {
    select(id) {
      if (!graph.select(id)) return false;
      cy.batch(() => {
        for (const n of graph.nodes) {
          const node = cy.getElementById(n.id);
          node.toggleClass("active", n.active);
          if (n.type === "repo") node.data("color", n.color);
        }
      });
      return true;
    },
    dispose() {
      observer.disconnect();
      camera.size = size;
      camera.viewport = { zoom: cy.zoom(), pan: { ...cy.pan() } };
      cy.destroy();
    },
  };
}

function sunChart(mount, groups, pick, selected, theme, camera) {
  const zh = chinese(),
    single = groups.length === 1;
  const all = groups.flatMap(([, rows]) => rows);
  const count = all.length;
  const wrap = document.createElement("div"),
    plot = document.createElement("div"),
    list = document.createElement("div");
  wrap.className = "sun-layout";
  plot.className = "sun-plot";
  list.className = "sun-list";
  wrap.append(plot, list);
  mount.append(wrap);
  const chart = window.echarts.init(plot);
  const center = document.createElement("div");
  center.className = "sun-count";
  const value = document.createElement("b"),
    caption = document.createElement("span");
  center.append(value, caption);
  plot.append(center);
  const format = new Intl.NumberFormat(zh ? "zh" : "en", {
    style: "percent",
    maximumFractionDigits: 1,
  });
  const percent = (n) => format.format(n / count);
  function show(
    n = count,
    label = single
      ? zh
        ? "条记录"
        : "records"
      : groups.length + (zh ? " 个仓库" : " repos"),
  ) {
    value.textContent = String(n);
    caption.textContent = label;
  }
  show();
  const kind = (r) => kindName(r.kind, zh);
  function bucket(rows, by) {
    const map = new Map();
    for (const r of rows) {
      const k = by(r);
      if (!map.has(k)) map.set(k, []);
      map.get(k).push(r);
    }
    return [...map].sort((a, b) => b[1].length - a[1].length);
  }
  const limit = 10;
  const parts = single ? bucket(all, kind) : groups.slice(0, limit);
  if (!single && groups.length > limit)
    parts.push([
      zh ? "其他" : "Other",
      groups.slice(limit).flatMap(([, rows]) => rows),
    ]);
  const detail = count <= 36;
  const data = parts.map(([name, rows], i) => {
    const parent = {
      name,
      info: name + " · " + rows.length + " · " + percent(rows.length),
      repo: single || i === limit ? null : name,
      first: rows[0].id,
      amount: rows.length,
    };
    return {
      ...parent,
      itemStyle: { color: i % 2 ? theme.tint : theme.rule },
      label: {
        show: rows.length / count >= 0.055,
        formatter: single
          ? name
          : i === limit
            ? "…"
            : String(i + 1).padStart(2, "0"),
        color: theme.ink,
        rotate: 0,
        fontSize: 12,
      },
      children: (detail
        ? rows.map((r) => [r.state, [r]])
        : bucket(rows, (r) => r.state)
      ).map(([state, items]) => {
        const r = items[0],
          [color, en, cn] = status(state);
        const individual = items.length === 1;
        return {
          name: name + "/" + r.id,
          value: items.length,
          amount: items.length,
          first: r.id,
          repo: parent.repo,
          record: individual ? r.id : null,
          info: individual
            ? describe(r, zh)
            : name +
              " · " +
              (zh ? cn : en) +
              " · " +
              items.length +
              " · " +
              percent(items.length),
          itemStyle: {
            color,
            borderColor:
              individual && r.id === selected ? theme.ink : theme.paper,
            borderWidth: individual && r.id === selected ? 2 : 1,
          },
        };
      }),
    };
  });
  chart.setOption({
    // The scene owns the transition. Draw every sector on the first frame.
    animation: false,
    textStyle: { fontFamily: theme.font },
    series: [
      {
        type: "sunburst",
        sort: null,
        nodeClick: false,
        label: { show: false },
        emphasis: { focus: "ancestor" },
        blur: { itemStyle: { opacity: 0.68 } },
        itemStyle: { borderColor: theme.paper, borderWidth: 2 },
        levels: [{}, { radius: ["42%", "70%"] }, { radius: ["70%", "95%"] }],
        data,
      },
    ],
  });
  const buttons = new Map();
  const byRecord = new Map();
  // Moving between adjacent rows in the same group should not pulse the ring.
  let highlighted;
  function preview(group, amount) {
    if (group !== highlighted) {
      if (highlighted)
        chart.dispatchAction({
          type: "downplay",
          seriesIndex: 0,
          name: highlighted,
        });
      if (group)
        chart.dispatchAction({
          type: "highlight",
          seriesIndex: 0,
          name: group,
        });
      highlighted = group;
    }
    if (group)
      show(amount, single ? group + " · " + percent(amount) : percent(amount));
    else show();
  }
  list.onmouseleave = () => {
    if (!list.contains(document.activeElement)) preview();
  };
  list.onfocusout = (e) => {
    if (!list.contains(e.relatedTarget) && !list.matches(":hover")) preview();
  };
  const entries = single ? all.map((r) => [r.id, [r]]) : groups;
  entries.forEach(([id, rows], i) => {
    const row = rows[0],
      button = document.createElement("button");
    const rank = document.createElement("small"),
      name = document.createElement("span"),
      num = document.createElement("b");
    name.textContent = single ? "#" + row.number + " · " + row.title : id;
    if (single) {
      const ns = "http://www.w3.org/2000/svg";
      const icon = document.createElementNS(ns, "svg");
      const use = document.createElementNS(ns, "use");
      use.setAttribute("href", "#ct-" + mark(row));
      icon.setAttribute("aria-hidden", "true");
      icon.setAttribute("width", "16");
      icon.setAttribute("height", "16");
      icon.style.color = status(row.state)[0];
      icon.append(use);
      button.title = describe(row, zh);
      button.setAttribute("aria-label", button.title);
      button.append(icon, name);
      // A review icon alone cannot distinguish approval from requested changes.
      if (
        row.kind === "review" ||
        !["OPEN", "CLOSED", "MERGED"].includes(row.state)
      ) {
        num.textContent = stateName(row.state, zh);
        num.style.color = status(row.state)[0];
        button.append(num);
      }
    } else {
      rank.textContent = String(i + 1).padStart(2, "0");
      num.textContent = String(rows.length);
      button.style.setProperty("--fraction", rows.length / groups[0][1].length);
      button.title = id + " · " + percent(rows.length);
      button.append(rank, name, num);
    }
    button.setAttribute(
      "aria-current",
      String(rows.some((r) => r.id === selected)),
    );
    button.onclick = () => pick(id);
    const group = single ? kind(row) : parts[Math.min(i, limit)][0];
    const amount = single
      ? data.find((part) => part.name === group).amount
      : rows.length;
    button.onmouseenter = button.onfocus = () => preview(group, amount);
    for (const r of rows) byRecord.set(r.id, button);
    buttons.set(id, button);
    list.append(button);
  });
  chart.on("click", ({ data: d }) => {
    if (!d) return;
    if (d.record || d.repo) pick(d.record || d.repo);
    else buttons.get(single ? d.first : groups[limit]?.[0])?.focus();
  });
  chart.on("mousemove", ({ data: d, event }) => {
    if (!d) return;
    if (highlighted) preview();
    show(d.amount, percent(d.amount));
    tooltip(
      d.info,
      plot.offsetLeft + event.offsetX,
      plot.offsetTop + event.offsetY,
    );
  });
  chart.on("mouseout", () => {
    tooltip();
    show();
  });
  list.scrollTop = camera.scrollTop ?? 0;
  const observer = new ResizeObserver(() => chart.resize());
  observer.observe(plot);
  return {
    select(id) {
      byRecord.get(selected)?.setAttribute("aria-current", "false");
      byRecord.get(id)?.setAttribute("aria-current", "true");
      let changed = false;
      for (const part of data)
        for (const segment of part.children) {
          if (
            !segment.record ||
            (segment.record !== selected && segment.record !== id)
          )
            continue;
          const active = segment.record === id;
          segment.itemStyle.borderWidth = active ? 2 : 1;
          segment.itemStyle.borderColor = active ? theme.ink : theme.paper;
          changed = true;
        }
      selected = id;
      if (changed) chart.setOption({ series: [{ data }] });
      return true;
    },
    dispose() {
      observer.disconnect();
      camera.scrollTop = list.scrollTop;
      chart.dispose();
    },
  };
}

function spaceChart(mount, data, pick, repo, theme, camera) {
  mount.classList.add("cosmos");
  const spin = document.querySelector("#spin");
  const nodeSize = (n) => Math.pow(n.size * (n.active ? 0.9 : 0.59), 3);
  const graph = new window.ForceGraph3D(mount, {
    controlType: "orbit",
    rendererConfig: { alpha: true, antialias: true },
  })
    .width(mount.clientWidth)
    .height(mount.clientHeight)
    .backgroundColor("rgba(0,0,0,0)")
    .showNavInfo(false)
    .nodeLabel("")
    .nodeColor("color")
    .nodeOpacity(1)
    .nodeResolution(16)
    .nodeVal(nodeSize)
    .nodeRelSize(1)
    .linkColor((l) =>
      l.pair ? theme.accent : l.main ? theme.soft : theme.line,
    )
    .linkOpacity(0.44)
    .linkWidth((l) => (l.pair ? 1.6 : 0))
    .enableNodeDrag(false)
    .cooldownTicks(0)
    .onNodeClick((n) => pick(n.id))
    .onNodeHover((n) => {
      if (!n) return tooltip();
      const pos = graph.graph2ScreenCoords(n.x, n.y, n.z);
      tooltip(n.info, pos.x, pos.y);
    });
  const extent = Math.max(
    100,
    ...data.nodes.map((n) => Math.hypot(n.x, n.y, n.z)),
  );
  const distance =
    extent *
    (repo ? 2.65 : 2.42) *
    Math.max(1, mount.clientHeight / mount.clientWidth);
  const size = mount.clientWidth + "/" + mount.clientHeight;
  const restore = camera.size === size;
  graph
    .graphData(data)
    .cameraPosition(
      restore ? camera.position : { x: 0, y: 0, z: distance },
      restore ? camera.target : undefined,
    );
  const controls = graph.controls();
  controls.autoRotateSpeed = 0.65;
  function rotate(flag) {
    controls.autoRotate = flag;
    spin.setAttribute("aria-pressed", String(flag));
    spin.dataset.hint = chinese()
      ? flag
        ? "暂停旋转"
        : "开始旋转"
      : flag
        ? "Pause rotation"
        : "Rotate";
    spin.setAttribute("aria-label", spin.dataset.hint);
  }
  const stop = () => rotate(false);
  stop();
  motion.addEventListener("change", stop);
  spin.hidden = false;
  spin.onclick = () => rotate(!controls.autoRotate);
  controls.addEventListener("start", () => {
    rotate(false);
    tooltip();
  });
  const makeLabels = () =>
    data.nodes
      .filter(
        (n) =>
          n.label && (n.type === "repo" || n.type === "author" || n.active),
      )
      .sort((a, b) => Number(b.active) - Number(a.active))
      .slice(0, repo ? 5 : 9)
      .map((n) => {
        const label = document.createElement("span");
        label.className = "tag";
        label.textContent = n.label;
        if (n.active) label.classList.add("selected-tag");
        mount.append(label);
        return { n, label, width: label.offsetWidth };
      });
  const glow = document.createElement("canvas");
  glow.className = "glow";
  mount.append(glow);
  const ctx = glow.getContext("2d");
  let labels = makeLabels();
  const stars = () =>
    data.nodes.filter(
      (n) => n.type === "repo" || n.type === "author" || n.active,
    );

  function track() {
    if (
      glow.width !== mount.clientWidth ||
      glow.height !== mount.clientHeight
    ) {
      glow.width = mount.clientWidth;
      glow.height = mount.clientHeight;
    }
    ctx.clearRect(0, 0, glow.width, glow.height);
    for (const n of stars()) {
      const { x, y } = graph.graph2ScreenCoords(n.x, n.y, n.z);
      const r = n.size * (n.type === "author" ? 3.5 : 1.8);
      const light = ctx.createRadialGradient(x, y, 0, x, y, r);
      light.addColorStop(0, n.color + "3d");
      light.addColorStop(0.3, n.color + "17");
      light.addColorStop(1, n.color + "00");
      ctx.fillStyle = light;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
    for (const n of data.nodes) {
      if (n.type !== "issue" && n.type !== "review") continue;
      const { x, y } = graph.graph2ScreenCoords(n.x, n.y, n.z);
      ctx.save();
      ctx.translate(x, y);
      if (n.type === "issue") ctx.rotate(Math.PI / 4);
      ctx.strokeStyle = n.color;
      ctx.lineWidth = 1.6;
      ctx.strokeRect(-5, -5, 10, 10);
      ctx.restore();
    }
    const occupied = [];
    for (const { n, label, width } of labels) {
      const point = graph.graph2ScreenCoords(n.x, n.y, n.z);
      const y = point.y;
      const x = n.active
        ? Math.max(
            width / 2 + 4,
            Math.min(mount.clientWidth - width / 2 - 4, point.x),
          )
        : point.x;
      label.hidden =
        point.x < 0 ||
        point.x > mount.clientWidth ||
        x < width / 2 + 4 ||
        x + width / 2 + 4 > mount.clientWidth ||
        y < 0 ||
        y + 34 > mount.clientHeight ||
        occupied.some(
          (p) =>
            Math.abs(x - p.x) < (p.width + width) / 2 + 6 &&
            Math.abs(y - p.y) < 24,
        );
      if (!label.hidden) {
        occupied.push({ x, y, width });
        label.style.left = x + "px";
        label.style.top = y + "px";
      }
    }
  }
  // Project labels after Three has updated the camera matrices, including on restore.
  const scene = graph.scene();
  const previous = scene.onAfterRender;
  const lens = graph.camera();
  let world, projection;
  scene.onAfterRender = function (...args) {
    previous.apply(this, args);
    if (
      world?.equals(lens.matrixWorld) &&
      projection?.equals(lens.projectionMatrix)
    )
      return;
    world = lens.matrixWorld.clone();
    projection = lens.projectionMatrix.clone();
    track();
  };
  const observer = new ResizeObserver(() => {
    world = undefined;
    graph.width(mount.clientWidth).height(mount.clientHeight);
  });
  observer.observe(mount);
  return {
    select(id) {
      if (!data.select(id)) return false;
      graph.nodeVal((n) => nodeSize(n));
      for (const { label } of labels) label.remove();
      labels = makeLabels();
      world = undefined;
      return true;
    },
    dispose() {
      scene.onAfterRender = previous;
      observer.disconnect();
      camera.size = size;
      camera.position = graph.cameraPosition();
      camera.target = controls.target.clone();

      motion.removeEventListener("change", stop);
      spin.onclick = null;
      mount.classList.remove("cosmos");
      graph.pauseAnimation();
      graph._destructor();
      graph.renderer().dispose();
      graph.renderer().forceContextLoss();
    },
  };
}
export function render(
  view,
  mount,
  groups,
  repo,
  selected,
  pick,
  aggregate = false,
  camera = {},
) {
  tip = document.querySelector("#tip");
  tip.hidden = true;
  const theme = canvasTheme(mount);
  const data =
    view === "sun"
      ? null
      : network(
          groups,
          repo,
          selected,
          mount.clientWidth / mount.clientHeight,
          view === "space",
          theme,
          aggregate,
        );
  const chart =
    view === "sun"
      ? sunChart(mount, groups, pick, selected, theme, camera)
      : view === "map"
        ? mapChart(mount, data, pick, repo, theme, camera)
        : spaceChart(mount, data, pick, repo, theme, camera);
  return {
    dispose: chart.dispose,
    select(id) {
      if (id === selected) return true;
      if (!chart.select(id)) return false;
      selected = id;
      return true;
    },
  };
}
