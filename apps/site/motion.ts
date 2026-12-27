import { useLayoutEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { engines } from "./charts.js";

export const motionAllowed = () =>
  !matchMedia("(prefers-reduced-motion: reduce)").matches;

// The marker shares the button's offset parent, including on wrapped mobile rows.
export function useMarker(route: URLSearchParams, full: boolean) {
  useLayoutEffect(() => {
    const rails = document.querySelectorAll<HTMLElement>(
      ".site-nav,.view-switch,.quick",
    );
    const measure = () =>
      rails.forEach((rail) => {
        const button = rail.querySelector<HTMLElement>(
          '[aria-pressed="true"],[aria-current="page"]',
        );
        rail.toggleAttribute("data-marked", !!button);
        if (!button) return;
        const {
          offsetLeft: x,
          offsetTop: y,
          offsetWidth: w,
          offsetHeight: h,
        } = button;
        rail.style.setProperty("--marker-x", x + "px");
        rail.style.setProperty("--marker-y", y + "px");
        rail.style.setProperty("--marker-w", w + "px");
        rail.style.setProperty("--marker-h", h + "px");
      });
    measure();
    const observer = new ResizeObserver(measure);
    rails.forEach((rail) => {
      observer.observe(rail);
      rail
        .querySelectorAll("button")
        .forEach((button) => observer.observe(button));
    });
    return () => observer.disconnect();
  }, [route, full]);
}

// Keep the previous view interactive until the requested local library is available.
// A later click, a changed filter or browser Back invalidates a pending request.
export function useViewSwitch(route: URLSearchParams) {
  const token = useRef(0);
  const active = useRef<ViewTransition | null>(null);
  const [pending, wait] = useState("");
  useLayoutEffect(() => {
    wait("");
    return () => {
      token.current++;
    };
  }, [route]);
  // A renderer can become ready between pointerdown and click. Cancel the
  // pending switch before it can move the control the reader is pressing.
  useLayoutEffect(() => {
    function interrupt(event: Event) {
      if (
        !(event.target instanceof Element) ||
        !event.target.closest(
          "button,a,input,select,textarea,summary,[role=button]",
        )
      )
        return;
      token.current++;
      wait("");
    }
    document.addEventListener("pointerdown", interrupt, true);
    document.addEventListener("click", interrupt, true);
    return () => {
      document.removeEventListener("pointerdown", interrupt, true);
      document.removeEventListener("click", interrupt, true);
    };
  }, []);
  // Keep the outgoing pixels over the already opaque next view. The document
  // and toolbar stay live, and a newer intent can supersede a delayed snapshot.
  function transition(scope: "detail" | "both" | "layout", commit: () => void) {
    const id = ++token.current;
    const root = document.documentElement;
    const panel = document
      .querySelector("section > article")
      ?.getBoundingClientRect();
    const visible =
      panel &&
      panel.top < innerHeight &&
      panel.bottom > 0 &&
      !document.fullscreenElement;
    active.current?.skipTransition();
    if (
      !motionAllowed() ||
      !document.startViewTransition ||
      (scope === "detail" && !visible)
    ) {
      commit();
      return;
    }
    root.dataset.ctTransition = scope === "both" && !visible ? "scene" : scope;
    const before = location.href;
    const animation = document.startViewTransition(() => {
      // Capture only the outgoing layer. A captured incoming subtree is
      // excluded from hit testing, which would swallow rapid follow-up clicks.
      if (active.current === animation) root.dataset.ctTransition = "release";
      if (id === token.current && location.href === before) flushSync(commit);
    });
    active.current = animation;
    void animation.finished.finally(() => {
      if (active.current === animation) {
        active.current = null;
        delete root.dataset.ctTransition;
      }
    });
  }
  async function switchTo(view: string, commit: () => void) {
    const id = ++token.current;
    wait("");
    if (document.getElementById("scene")?.dataset.viewName === view) return;
    if (Object.hasOwn(engines, view)) {
      wait(view);
      try {
        await engines[view].load();
      } catch {
        // Direct navigation and retry share the chart's existing error state.
      }
      if (id !== token.current) return;
      wait("");
    }
    const current = document.getElementById("scene")?.dataset.viewName;
    transition(
      (current === "path" || view === "path") && !document.fullscreenElement
        ? "layout"
        : "both",
      commit,
    );
  }
  return { pending, switchTo, transition };
}
