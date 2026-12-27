import { useLayoutEffect, useRef, useState } from "react";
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
  const [pending, wait] = useState("");
  useLayoutEffect(() => {
    wait("");
    return () => {
      token.current++;
    };
  }, [route]);
  async function switchTo(view: string, commit: () => void) {
    const id = ++token.current;
    wait("");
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
    commit();
  }
  return { pending, switchTo };
}
