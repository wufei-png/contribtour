import { test } from "node:test";
import assert from "node:assert/strict";
import { clips, sample } from "../packages/player/media.ts";
test("mix uses absolute time, bounded fades and safe filenames", () => {
  const clip = {
    file: "mix.wav",
    start: 1,
    length: 6,
    offset: 2,
    gain: 0.5,
    fade: 2,
    muted: false,
  };
  assert.deepEqual(sample(clip, 2), { elapsed: 3000, gain: 0.25 });
  assert.equal(sample(clip, 7), undefined);
  assert.equal(sample({ ...clip, muted: true }, 2), undefined);
  assert.throws(() => clips([{ ...clip, file: "../a.wav" }], 10));
  assert.deepEqual(clips([Object.assign({ private: "x" }, clip)], 10), [clip]);
});
