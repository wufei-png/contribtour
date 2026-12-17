import React, { useEffect, useRef, useState } from "react";
import { validAudio } from "./media.ts";

// Text timing stays authoritative: silence pads short clips, long clips stop at the cut.
export function AudioTrack({
  file,
  root,
  running,
  elapsed,
  speed = 1,
  gain = 1,
  zh,
}: {
  file?: string;
  root: string;
  running: boolean;
  elapsed: number;
  speed?: number;
  gain?: number;
  zh: boolean;
}) {
  const ref = useRef<HTMLAudioElement>(null);
  const [failed, setFailed] = useState(false);
  const src = file && validAudio(file) ? root + file : undefined;
  useEffect(() => {
    setFailed(false);
  }, [src]);
  useEffect(() => {
    if (ref.current) ref.current.volume = Math.min(1, Math.max(0, gain));
  }, [gain, src]);
  useEffect(() => {
    const audio = ref.current;
    if (!audio || !running || !src) return;
    let live = true;
    audio.playbackRate = speed;
    audio.play().catch(() => {
      if (live) setFailed(true);
    });
    return () => {
      live = false;
      audio.pause();
    };
  }, [src, running, speed]);
  useEffect(() => {
    const a = ref.current;
    if (!a || !src) return;
    const sync = () => {
      if (Math.abs(a.currentTime - elapsed / 1000) > 0.24 || !running)
        a.currentTime = Math.min(elapsed / 1000, a.duration || Infinity);
    };
    if (a.readyState) sync();
    else a.addEventListener("loadedmetadata", sync);
    return () => a.removeEventListener("loadedmetadata", sync);
  }, [src, elapsed, running]);
  if (!file) return null;
  return (
    <div>
      <audio
        ref={ref}
        key={src}
        preload="metadata"
        src={src}
        onError={() => setFailed(true)}
      />
      <small>
        {failed || !src
          ? zh
            ? "音轨不可用，继续文字导览"
            : "Audio unavailable · text only"
          : "♪ " + file}
      </small>
    </div>
  );
}
