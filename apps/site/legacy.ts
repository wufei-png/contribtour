import { key, type Snapshot } from "../../packages/core/index.ts";

// Old Atlas bookmarks use a query. The reader owns its hash after navigation.
export function atlasRoute(search: string, data: Snapshot) {
  const old = new URLSearchParams(search);
  const route = new URLSearchParams();
  const lang = old.get("lang");
  if (lang === "en" || lang === "zh") route.set("lang", lang);
  const view = old.get("view");
  if (view && ["list", "map", "space", "sun"].includes(view))
    route.set("view", view === "list" ? "records" : view);
  const alias = old.get("case");
  const ref =
    alias && data.profile?.featured.find((x) => x.alias === alias)?.ref;
  const item = ref && data.items.find((x) => x.kind === "pr" && key(x) === ref);
  if (item) {
    if (route.has("view") && view !== "list") {
      route.set("repo", item.repo);
      route.set("item", item.id);
    } else {
      route.set("view", "path");
      route.set("read", "1");
      route.set("tour", item.id);
      route.set("version", "2");
      route.set("step", "record");
    }
  }
  return route;
}
