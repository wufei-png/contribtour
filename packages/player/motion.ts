import type { Frame } from "./editing.ts";
import { useLayoutEffect, useRef, useState } from "react";
import type { Scene } from "./story.ts";

// Framing is relative to the 320 × 212 artwork, inside the author's zoom.
// Keep labels fixed while the lens follows the important point in each shot.
const lens: Record<Scene, string[]> = {
  record: [
    "translate(-7px,6px) scale(.93)",
    "translate(4px,-2px) scale(1.08)",
    "scale(1)",
  ],
  problem: ["translate(13px,0) scale(.94)", "scale(1.14)", "scale(1)"],
  change: [
    "translate(12px,-6px) scale(.94)",
    "translate(-12px,10px) scale(1.08)",
    "scale(1)",
  ],
  test: ["scale(.92)", "translate(-9px,0) scale(1.04)", "scale(1)"],
  result: [
    "translate(8px,4px) scale(.95)",
    "translate(-7px,-5px) scale(1.08)",
    "scale(1)",
  ],
};
export function useShot(
  scene: Scene | undefined,
  id: string | undefined,
  duration: number,
  elapsed: number,
  running: boolean,
  speed: number,
  camera?: Frame[],
) {
  const frame = useRef<HTMLDivElement>(null);
  const tracks = useRef<Animation[]>([]);
  const [reduced, set] = useState(
    () => matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  useLayoutEffect(() => {
    const q = matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => set(q.matches);
    q.addEventListener("change", update);
    return () => q.removeEventListener("change", update);
  }, []);
  useLayoutEffect(() => {
    const el = frame.current;
    if (!el || !scene || !el.animate || reduced || !(duration > 0)) return;
    const animate = (selector: string, keyframes: Keyframe[]) => {
      el.querySelectorAll(selector).forEach((node) => {
        const animation = node.animate(keyframes, {
          duration,
          fill: "both",
          easing: "linear",
        });
        animation.pause();
        tracks.current.push(animation);
      });
    };
    animate(
      ".lens",
      camera?.length
        ? camera.map((c) => ({
            offset: Math.min(1, (c.at * 1000) / duration),
            transform: `translate(${c.x}px,${c.y}px) scale(${c.scale})`,
            easing: "ease-in-out",
          }))
        : lens[scene].map((transform) => ({
            transform,
            easing: "ease-in-out",
          })),
    );
    animate(".travel", [
      { strokeDashoffset: 1.1, opacity: 0 },
      { offset: 0.08, opacity: 1 },
      { offset: 0.74, strokeDashoffset: 0, opacity: 1 },
      { strokeDashoffset: 0, opacity: 0 },
    ]);
    animate(".pulse", [
      { transform: "scale(.63)", opacity: 0 },
      { offset: 0.35, transform: "scale(.78)", opacity: 0.8 },
      { offset: 0.78, transform: "scale(1.22)", opacity: 0 },
      { transform: "scale(1.22)", opacity: 0 },
    ]);
    animate(".sheet", [
      { transform: "translate(-26px,14px)" },
      { offset: 0.48, transform: "translate(0,0)", easing: "ease-out" },
      { transform: "translate(0,0)" },
    ]);
    animate(".detail-reveal", [
      { opacity: 0.72, transform: "translateY(5px)" },
      { opacity: 1, transform: "none", offset: 0.22 },
      { opacity: 1, transform: "none" },
    ]);
    animate(".shot-progress", [
      { transform: "scaleX(0)" },
      { transform: "scaleX(1)" },
    ]);
    return () => {
      for (const a of tracks.current) a.cancel();
      tracks.current = [];
    };
  }, [scene, id, duration, reduced, camera]);
  useLayoutEffect(() => {
    for (const a of tracks.current) {
      // Interpolate natively between player ticks. Re-anchor after a seek or pause.
      if (a.playbackRate !== speed) a.playbackRate = speed;
      if (
        !running ||
        a.playState === "paused" ||
        Math.abs(Number(a.currentTime) - elapsed) > 85
      )
        a.currentTime = elapsed;
      if (running && a.playState === "paused" && elapsed < duration) a.play();
      if (!running && a.playState !== "paused") a.pause();
    }
  });
  return frame;
}
