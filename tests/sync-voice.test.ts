import { test } from "node:test";
import assert from "node:assert/strict";
import { joinSpeech, waveParts } from "../apps/studio/sync-voice.ts";
import { syncStep, voiceTimes } from "../packages/player/sync.ts";
import { captionAt } from "../packages/player/captions.ts";
test("subtitle boundaries are derived from PCM bytes, not text length", () => {
  const wav = Buffer.alloc(44 + 4000);
  wav.write("RIFF");
  wav.write("WAVEfmt ", 8);
  wav.writeUInt32LE(16, 16);
  wav.writeUInt16LE(1, 20);
  wav.writeUInt32LE(2000, 28);
  wav.write("data", 36);
  wav.writeUInt32LE(4000, 40);
  const voice = joinSpeech([wav, wav]);
  assert.deepEqual(voice.starts, [0, 2]);
  assert.equal(waveParts(voice.data).pcm.length, 8000);
  const s = syncStep(
    {
      ref: "a",
      id: "a",
      seconds: 1,
      text: "Start. End.",
      zh: "开。关。",
      cameraKeys: [{ at: 1, x: 0, y: 0, scale: 1 }],
    },
    "zh",
    { ...voice, file: "a.wav" },
  );
  assert.equal(s.seconds, 4.3);
  assert.equal(s.cameraKeys![0].at, 4.3);
  assert.equal(captionAt(s, 1999, true).text, "开。");
  assert.equal(captionAt(s, 2000, true).text, "关。");
  assert.equal(captionAt(s, 2000, false).text, s.text);
  assert.throws(() => voiceTimes({ ...s, seconds: 2 }));
  assert.throws(() => waveParts(wav.subarray(0, 45)));
});
