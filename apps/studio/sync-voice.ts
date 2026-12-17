import { readFile, writeFile, lstat } from "node:fs/promises";
import { createHash } from "node:crypto";
import { sentences } from "../../packages/player/claims.ts";
import { synthesize, voiceSpec } from "./voice.ts";
export function waveParts(data: Buffer) {
  if (
    data.toString("ascii", 0, 4) !== "RIFF" ||
    data.toString("ascii", 8, 12) !== "WAVE"
  )
    throw Error("Not PCM");
  let fmt: Buffer | undefined, pcm: Buffer | undefined;
  for (let i = 12; i + 8 <= data.length;) {
    const size = data.readUInt32LE(i + 4),
      name = data.toString("ascii", i, i + 4);
    if (i + 8 + size > data.length) throw Error("Truncated wave");
    const part = data.subarray(i + 8, i + 8 + size);
    if (name === "fmt ") fmt = part;
    if (name === "data") pcm = part;
    i += 8 + size + (size % 2);
  }
  if (
    !fmt ||
    fmt.length < 16 ||
    fmt.readUInt16LE(0) !== 1 ||
    !fmt.readUInt32LE(8) ||
    !pcm?.length
  )
    throw Error("Missing PCM");
  return { fmt: fmt.subarray(0, 16), pcm };
}
export function joinSpeech(inputs: Buffer[]) {
  const chunks = inputs.map(waveParts),
    fmt = chunks[0].fmt;
  const starts: number[] = [];
  let bytes = 0;
  for (const c of chunks) {
    if (!fmt.equals(c.fmt)) throw Error("Incompatible audio");
    starts.push(bytes / fmt.readUInt32LE(8));
    bytes += c.pcm.length;
  }
  const head = Buffer.alloc(44);
  head.write("RIFF");
  head.writeUInt32LE(36 + bytes, 4);
  head.write("WAVEfmt ", 8);
  head.writeUInt32LE(16, 16);
  fmt.copy(head, 20);
  head.write("data", 36);
  head.writeUInt32LE(bytes, 40);
  return {
    data: Buffer.concat([head, ...chunks.map((c) => c.pcm)]),
    starts,
    duration: bytes / fmt.readUInt32LE(8),
  };
}
export async function synchronize(
  input: Parameters<typeof voiceSpec>[0],
  signal?: AbortSignal,
) {
  voiceSpec(input);
  const parts = sentences(input.text);
  if (!parts.length || parts.length > 24)
    throw Error("Split long narration first");
  let cached = true;
  const files: string[] = [],
    buffers: Buffer[] = [];
  for (const text of parts) {
    signal?.throwIfAborted();
    const clip = await synthesize({ ...input, text });
    cached &&= clip.cached;
    files.push(clip.file);
    buffers.push(await readFile("content/audio/" + clip.file));
  }
  const { data, starts, duration } = joinSpeech(buffers);
  if (duration > 599) throw Error("Narration too long");
  const file =
    "voice-" +
    createHash("sha256").update(JSON.stringify(files)).digest("hex") +
    ".wav";
  const dest = "content/audio/" + file;
  try {
    await writeFile(dest, data, { flag: "wx", mode: 0o600 });
    cached = false;
  } catch (e) {
    if (
      (e as NodeJS.ErrnoException).code !== "EEXIST" ||
      !(await lstat(dest)).isFile() ||
      !(await readFile(dest)).equals(data)
    )
      throw e;
  }
  return { file, cached, duration, starts };
}
