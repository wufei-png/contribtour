import { status, describe } from "./status.ts";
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
    "拖动画布 · 滚轮缩放 · 点击节点聚焦 · 亮线表示关闭关联",
  ),
  space: library(
    "3d-force-graph",
    "3d-force-graph",
    "vasturiano/3d-force-graph",
    "拖动旋转 · 滚轮缩放 · 点击星点聚焦 · 亮线表示关闭关联",
  ),
  sun: library(
    "Apache ECharts",
    "echarts",
    "apache/echarts",
    "内圈选仓库 · 外圈选 PR 或 Issue · 每格一条贡献",
  ),
};
const chinese = () => document.documentElement.lang.startsWith("zh");
const tau = 2 * Math.PI;
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const colors = { author: "#ffffff", repo: "#595959", relation: "#d6d6d6" };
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
  const stretch = Math.min(2.25, Math.max(0.72, aspect));
  for (const [id, rows] of groups) {
    const radius = 21 + 13 * Math.sqrt(rows.length);
    for (let step = 0; ; step++) {
      const angle = step * 2.39996 + 0.37;
      const dist = 6 * Math.sqrt(step);
      const x = Math.cos(angle) * dist * stretch,
        y = Math.sin(angle) * dist;
      if (Math.hypot(x / stretch, y) < radius + 43) continue;
      if (
        hubs.some(
          (h) =>
            Math.hypot((h.x - x) / Math.max(1, stretch * 0.82), h.y - y) <
            radius + h.radius + 6,
        )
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
function network(groups, repo, selected, aspect, space) {
  const hubs = repo
    ? [{ x: 0, y: 0, z: 0 }]
    : space
      ? sphere(groups)
      : pack(groups, aspect);
  const nodes = [],
    links = [];
  const active = new Set([selected]);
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
    const size = repo ? 30 : 8 + Math.sqrt(rows.length) * 2.7;
    nodes.push({
      id,
      x,
      y,
      z,
      size,
      type: "repo",
      label: repo || index < 12 ? name : "",
      info: id + " · " + rows.length,
    });
    if (!repo) links.push({ source: "author", target: id, main: true });
    // Place connected pairs next to each other in the focused view.
    const sorted = [];
    for (const item of rows) {
      if (sorted.includes(item)) continue;
      sorted.push(item);
      if (repo)
        sorted.push(
          ...rows.filter(
            (r) => item.related.includes(r.id) && !sorted.includes(r),
          ),
        );
    }
    sorted.forEach((item, j) => {
      // Leave room above each repository for its label.
      const ring = Math.floor(j / 6);
      const ringSize = Math.min(6, sorted.length - 6 * ring);
      const angleStep = Math.min(1.3, 3.75 / Math.max(1, ringSize - 1));
      const a = repo
        ? (j * tau) / rows.length - Math.PI / 2
        : space
          ? j * 2.39996 + index
          : Math.PI / 2 + ((j % 6) - (ringSize - 1) / 2) * angleStep;
      const r = repo
        ? 172
        : space
          ? 16 + 11.5 * Math.sqrt(j + 1)
          : 31 + 16 * ring;
      nodes.push({
        id: item.id,
        x: x + r * Math.cos(a),
        y: y + r * Math.sin(a),
        z: z + (repo ? 60 : 32) * Math.sin(j * 2.3),
        size: repo ? 14 : 8,
        type: item.kind,
        state: item.state,
        info: describe(item, chinese()),
        label: repo ? "#" + item.number : "",
      });
      links.push({ source: id, target: item.id });
      for (const target of item.targets || []) {
        if (!ids.has(target)) continue;
        links.push({ source: item.id, target, pair: true });
        if (item.id === selected) active.add(target);
        if (target === selected) active.add(item.id);
      }
    });
  });
  for (const node of nodes) {
    node.active = active.has(node.id);
    node.color = colors[node.type] || status(node.state)[0];
  }
  return { nodes, links };
}

function mapChart(mount, graph, pick, repo) {
  const cy = window.cytoscape({
    container: mount,
    pixelRatio: 2,
    minZoom: 0.08,
    maxZoom: 6,
    userPanningEnabled: true,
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
          color: "#eeeeee",
          "font-size": repo ? 11 : 14,
          "font-family": "-apple-system, BlinkMacSystemFont, sans-serif",
          "font-weight": 500,
          "text-outline-color": "#080808",
          "text-outline-width": 2,
          "text-margin-y": -5,
          "overlay-padding": 4,
          "overlay-color": "data(color)",
          "overlay-opacity": 0,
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
          "border-color": "#bdbdbd",
          "border-width": 1.5,
          "overlay-padding": 7,
          "overlay-opacity": 0,
        },
      },
      {
        selector: 'node[type="author"]',
        style: {
          "overlay-padding": 12,
          "overlay-opacity": 0,
          "font-size": 15,
          "font-weight": 600,
        },
      },
      {
        selector: "edge",
        style: {
          width: 1.25,
          "line-color": "#727272",
          opacity: 0.66,
          "curve-style": "straight",
        },
      },
      {
        selector: "edge.main",
        style: { width: 1, "line-color": "#bbbbbb", opacity: 0.32 },
      },
      {
        selector: "edge.pair",
        style: {
          width: 2.4,
          "line-color": colors.relation,
          opacity: 1,
          "curve-style": "bezier",
        },
      },
      { selector: ".fade", style: { opacity: 0.13 } },
      {
        selector: "node.active, node.hot",
        style: {
          "border-width": 3,
          "border-color": "white",
          "overlay-opacity": 0.14,
          "z-index": 5,
        },
      },
    ],
  });
  const fit = () => {
    cy.resize();
    cy.fit(undefined, repo ? 48 : 26);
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
  return () => {
    observer.disconnect();
    cy.destroy();
  };
}

function sunChart(mount, groups, pick, selected) {
  const chart = window.echarts.init(mount);
  const count = groups.reduce((sum, [, rows]) => sum + rows.length, 0);
  chart.setOption({
    animation: !reduce,
    series: [
      {
        type: "sunburst",
        radius: ["31%", "92%"],
        sort: null,
        nodeClick: false,
        emphasis: { focus: "ancestor" },
        itemStyle: { borderColor: "#0a0a0a", borderWidth: 1 },
        levels: [{}, { radius: ["31%", "69%"] }, { radius: ["69%", "92%"] }],
        data: groups.map(([repo, rows]) => ({
          id: repo,
          name: repo.split("/")[1],
          info: repo + " · " + rows.length,
          itemStyle: { color: "#292929" },
          label: {
            show: groups.length > 1 && rows.length / count > 0.018,
            rotate: "radial",
            color: "#fff",
            width: Math.min(
              132,
              mount.clientWidth * 0.15,
              mount.clientHeight * 0.15,
            ),
            overflow: "truncate",
          },
          children: rows.map((item) => ({
            id: item.id,
            name:
              (item.kind === "issue"
                ? "◆"
                : item.kind === "review"
                  ? "■"
                  : "●") +
              (count <= 32 && mount.clientWidth > 450
                ? " #" + item.number
                : ""),
            value: 1,
            info: describe(item, chinese()),
            itemStyle: {
              color: status(item.state)[0],
              borderColor: item.id === selected ? "white" : "#101010",
              borderWidth: item.id === selected ? 4 : 1,
            },
            label: {
              show: true,
              color: "#0a0a0a",
              rotate: "radial",
              fontSize: count > 36 ? 8 : 11,
            },
          })),
        })),
      },
    ],
  });
  const center = document.createElement("div");
  center.className = "sun-count";
  const value = document.createElement("b");
  value.textContent = String(count);
  center.append(value, groups.length + (chinese() ? " 个仓库" : " repos"));
  mount.append(center);
  chart.on("click", (e) => {
    if (e.data?.id) pick(e.data.id);
  });
  chart.on("mousemove", (e) => {
    if (e.data) tooltip(e.data.info, e.event.offsetX, e.event.offsetY);
  });
  chart.on("mouseout", () => tooltip());
  const observer = new ResizeObserver(() => chart.resize());
  observer.observe(mount);
  return () => {
    observer.disconnect();
    chart.dispose();
  };
}

function spaceChart(mount, data, pick, repo) {
  mount.classList.add("cosmos");
  const spin = document.querySelector("#spin");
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
    .nodeVal((n) => Math.pow(n.size * (n.active ? 0.9 : 0.59), 3))
    .nodeRelSize(1)
    .linkColor((l) =>
      l.pair ? colors.relation : l.main ? "#a3a3a3" : "#949494",
    )
    .linkOpacity(0.44)
    .linkWidth((l) => (l.pair ? 1.6 : 0))
    .linkDirectionalParticles((l) => (!reduce && l.main ? 1 : 0))
    .linkDirectionalParticleWidth(1.8)
    .linkDirectionalParticleSpeed(0.005)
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
  graph.graphData(data).cameraPosition({ x: 0, y: 0, z: distance });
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
  rotate(!reduce);
  spin.hidden = false;
  spin.onclick = () => rotate(!controls.autoRotate);
  controls.addEventListener("start", () => {
    rotate(false);
    tooltip();
  });
  const labels = data.nodes
    .filter(
      (n) => n.label && (n.type === "repo" || n.type === "author" || n.active),
    )
    .slice(0, repo ? 5 : 9)
    .map((n) => {
      const label = document.createElement("span");
      label.className = "tag";
      label.textContent = n.label;
      mount.append(label);
      return { n, label, width: label.offsetWidth };
    });
  const glow = document.createElement("canvas");
  glow.className = "glow";
  mount.append(glow);
  const ctx = glow.getContext("2d");
  const stars = data.nodes.filter(
    (n) => n.type === "repo" || n.type === "author" || n.active,
  );
  let frame;
  function track() {
    if (
      glow.width !== mount.clientWidth ||
      glow.height !== mount.clientHeight
    ) {
      glow.width = mount.clientWidth;
      glow.height = mount.clientHeight;
    }
    ctx.clearRect(0, 0, glow.width, glow.height);
    for (const n of stars) {
      const { x, y } = graph.graph2ScreenCoords(n.x, n.y, n.z);
      const r = n.size * (n.type === "author" ? 1.35 : 1.1);
      const light = ctx.createRadialGradient(x, y, 0, x, y, r);
      light.addColorStop(0, n.color + "70");
      light.addColorStop(0.3, n.color + "1c");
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
      const { x, y } = graph.graph2ScreenCoords(n.x, n.y, n.z);
      label.hidden =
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
    frame = requestAnimationFrame(track);
  }
  track();
  const observer = new ResizeObserver(() =>
    graph.width(mount.clientWidth).height(mount.clientHeight),
  );
  observer.observe(mount);
  return () => {
    cancelAnimationFrame(frame);
    observer.disconnect();
    graph.pauseAnimation();
    graph._destructor();
    graph.renderer().dispose();
    graph.renderer().forceContextLoss();
  };
}
export function render(view, mount, groups, repo, selected, pick) {
  tip = document.querySelector("#tip");
  tip.hidden = true;
  if (view === "sun") return sunChart(mount, groups, pick, selected);
  const data = network(
    groups,
    repo,
    selected,
    mount.clientWidth / mount.clientHeight,
    view === "space",
  );
  return view === "map"
    ? mapChart(mount, data, pick, repo)
    : spaceChart(mount, data, pick, repo);
}
