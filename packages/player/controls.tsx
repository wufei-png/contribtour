import React, { useEffect, useRef } from "react";
import "./controls.css";

export function hint(label: string, shortcut?: string) {
  return { "aria-label": label, "data-hint": label, "data-key": shortcut };
}

// One overlay, outside scrollable toolbars. Button names work without hovering.
export function Hints() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const box = ref.current!;
    let current: HTMLElement | null = null;
    function hide() {
      box.hidden = true;
      current = null;
    }
    function open(e: Event) {
      if (e instanceof PointerEvent && e.pointerType === "touch") return;
      const el =
        e.target instanceof Element
          ? e.target.closest<HTMLElement>("[data-hint]")
          : null;
      if (
        !el ||
        el.matches(":disabled") ||
        (e.type === "focusin" &&
          !(e.target as Element).matches(":focus-visible"))
      ) {
        hide();
        return;
      }
      if (current === el) return;
      current = el;
      box.textContent = el.dataset.hint || "";
      if (el.dataset.key) {
        const key = document.createElement("kbd");
        key.textContent = el.dataset.key;
        box.append(key);
      }
      const r = el.getBoundingClientRect();
      box.hidden = false;
      box.style.left =
        Math.max(
          6,
          Math.min(
            innerWidth - box.offsetWidth - 6,
            r.left + (r.width - box.offsetWidth) / 2,
          ),
        ) + "px";
      box.style.top =
        (r.top > box.offsetHeight + 12
          ? r.top - box.offsetHeight - 7
          : r.bottom + 7) + "px";
    }
    function leave(e: FocusEvent | PointerEvent) {
      if (!(
        e.relatedTarget instanceof Node && current?.contains(e.relatedTarget)
      ))
        hide();
    }
    document.addEventListener("pointerover", open);
    document.addEventListener("pointerout", leave);
    document.addEventListener("focusin", open);
    document.addEventListener("focusout", leave);
    document.addEventListener("keydown", hide);
    document.addEventListener("pointerdown", hide);
    window.addEventListener("scroll", hide, true);
    window.addEventListener("resize", hide);
    return () => {
      document.removeEventListener("pointerover", open);
      document.removeEventListener("pointerout", leave);
      document.removeEventListener("focusin", open);
      document.removeEventListener("focusout", leave);
      document.removeEventListener("keydown", hide);
      document.removeEventListener("pointerdown", hide);
      window.removeEventListener("scroll", hide, true);
      window.removeEventListener("resize", hide);
    };
  }, []);
  return <div className="key-hint" aria-hidden="true" hidden ref={ref} />;
}
