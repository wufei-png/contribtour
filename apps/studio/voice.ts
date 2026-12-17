import { createHash } from "node:crypto";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { lstat, mkdir, mkdtemp, writeFile, rm, rename } from "node:fs/promises";
import { join } from "node:path";
const run = promisify(execFile);
let busy = false;
export function voiceSpec({
  text,
  language,
  rate,
}: {
  text: string;
  language: string;
  rate: number;
}) {
  if (
    typeof text !== "string" ||
    !text.trim() ||
    text.length > 1500 ||
    !["zh", "en"].includes(language) ||
    ![135, 165, 195].includes(rate)
  )
    throw Error("Invalid voice request");
  const voice = language === "zh" ? "Tingting" : "Samantha";
  const digest = createHash("sha256")
    .update(JSON.stringify([voice, text, rate, "v1"]))
    .digest("hex");
  return { voice, file: "voice-" + digest + ".wav", text, rate };
}
export async function synthesize(input: Parameters<typeof voiceSpec>[0]) {
  const { voice, file, text, rate } = voiceSpec(input);
  if (process.platform !== "darwin" || busy)
    throw Error("Local voice unavailable");
  busy = true;
  const dir = "content/audio",
    out = join(dir, file);
  try {
    await mkdir(dir, { recursive: true });
    if (!(await lstat(dir)).isDirectory())
      throw Error("Invalid audio directory");
    const prior = await lstat(out).catch((e) => {
      if (e.code !== "ENOENT") throw e;
    });
    if (prior) {
      if (!prior.isFile() || prior.size <= 44)
        throw Error("Invalid voice cache");
      return { file, cached: true };
    }
    const tmp = await mkdtemp(join(dir, ".voice-"));
    try {
      const script = join(tmp, "input.txt"),
        aiff = join(tmp, "voice.aiff"),
        wav = join(tmp, "voice.wav");
      await writeFile(script, text, { mode: 0o600 });
      await run(
        "/usr/bin/say",
        ["-v", voice, "-r", String(rate), "-f", script, "-o", aiff],
        { timeout: 60000 },
      );
      await run(
        "/usr/bin/afconvert",
        ["-f", "WAVE", "-d", "LEI16", aiff, wav],
        { timeout: 15000 },
      );
      if ((await lstat(wav)).size <= 44) throw Error("Empty output");
      await rename(wav, out);
      return { file, cached: false };
    } finally {
      await rm(tmp, { recursive: true, force: true });
    }
  } finally {
    busy = false;
  }
}
