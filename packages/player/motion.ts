import type { Frame } from "./editing.ts";
import { useLayoutEffect, useRef, useState } from "react";
import type { Scene } from "./story.ts";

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
        : [
            { transform: "translateY(5px)" },
            { transform: "translateY(0px)", offset: 0.2 },
            { transform: "translateY(0px)" },
          ],
    );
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
