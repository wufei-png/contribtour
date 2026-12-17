import React, { useState, useEffect } from "react";
export function Narrate({
  text,
  zh,
  pause,
  rate = 1,
}: {
  text: string;
  zh: boolean;
  pause: () => void;
  rate?: number;
}) {
  const [speaking, set] = useState(false);
  const [missing, warn] = useState(false);
  useEffect(() => {
    warn(false);
    set(false);
    return () => {
      window.speechSynthesis?.cancel();
    };
  }, [text, zh]);
  if (!window.speechSynthesis) return null;
  function start() {
    if (speaking) {
      window.speechSynthesis.cancel();
      set(false);
      return;
    }
    const voice = window.speechSynthesis
      .getVoices()
      .find(
        (v) =>
          v.localService &&
          v.lang
            .toLowerCase()
            .startsWith(/[\u4e00-\u9fff]/.test(text) ? "zh" : "en"),
      );
    if (!voice) {
      warn(true);
      return;
    }
    warn(false);
    pause();
    const msg = new SpeechSynthesisUtterance(text);
    msg.voice = voice;
    msg.lang = voice.lang;
    msg.rate = rate;
    msg.onend = msg.onerror = () => set(false);
    set(true);
    window.speechSynthesis.speak(msg);
  }
  return (
    <>
      <button type="button" aria-pressed={speaking} onClick={start}>
        {speaking
          ? zh
            ? "停止朗读"
            : "Stop voice"
          : zh
            ? "朗读本步"
            : "Read step"}
      </button>
      {missing && (
        <small role="status">
          {zh ? "没有匹配的本地语音" : "No matching local voice"}
        </small>
      )}
    </>
  );
}
