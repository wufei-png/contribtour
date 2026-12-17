import { useEffect, useRef, useState } from "react";

type LegacyDocument = Document & {
  webkitFullscreenElement?: Element;
  webkitExitFullscreen?: () => void;
};
type LegacyElement = HTMLElement & { webkitRequestFullscreen?: () => void };
export function useFullscreen() {
  const ref = useRef<HTMLDivElement>(null);
  const [full, set] = useState(false),
    [blocked, warn] = useState(false);
  const doc = document as LegacyDocument;
  useEffect(() => {
    const sync = () => {
      set(
        (doc.fullscreenElement || doc.webkitFullscreenElement) ===
          ref.current && !!ref.current,
      );
      warn(false);
    };
    const error = () => warn(true);
    const events = ["fullscreenchange", "webkitfullscreenchange"];
    for (const event of events) doc.addEventListener(event, sync);
    doc.addEventListener("fullscreenerror", error);
    return () => {
      for (const event of events) doc.removeEventListener(event, sync);
      doc.removeEventListener("fullscreenerror", error);
    };
  }, [doc]);
  async function toggle() {
    const el = ref.current as LegacyElement | null;
    if (!el) return;
    try {
      if (doc.fullscreenElement === el) await doc.exitFullscreen();
      else if (doc.webkitFullscreenElement === el && doc.webkitExitFullscreen)
        doc.webkitExitFullscreen();
      else if (el.requestFullscreen) await el.requestFullscreen();
      else if (el.webkitRequestFullscreen) el.webkitRequestFullscreen();
      else warn(true);
    } catch {
      warn(true);
    }
  }
  return { ref, full, blocked, toggle };
}
