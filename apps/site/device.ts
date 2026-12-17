import { checkedAnswer, type Question } from "../ask/service.ts";
import type { Snapshot } from "../../packages/core/index.ts";
type Session = {
  prompt: (text: string, options: { signal: AbortSignal }) => Promise<string>;
  destroy: () => void;
};
export type Device = {
  create: (options: {
    signal: AbortSignal;
    initialPrompts: { role: string; content: string }[];
    monitor: (m: EventTarget) => void;
  }) => Promise<Session>;
};
export async function deviceAnswer(
  api: Device,
  d: Snapshot,
  input: Question,
  signal: AbortSignal,
  progress: (n: number) => void,
) {
  signal.throwIfAborted();
  // The transport is injected. No network fallback or server credentials.
  const result = await checkedAnswer(
    d,
    input,
    { MODEL: "browser", MODEL_URL: "https://device.invalid" },
    async () => true,
    async (_, options) => {
      const { messages } = JSON.parse(String(options?.body));
      signal.throwIfAborted();
      const session = await api.create({
        signal,
        initialPrompts: [messages[0]],
        monitor(m) {
          m.addEventListener("downloadprogress", (e) => {
            if (!signal.aborted)
              progress(Math.round((e as ProgressEvent).loaded * 100));
          });
        },
      });
      try {
        const content = await session.prompt(messages[1].content, { signal });
        signal.throwIfAborted();
        return Response.json({ choices: [{ message: { content } }] });
      } finally {
        session.destroy();
      }
    },
  );
  return Response.json(result);
}
