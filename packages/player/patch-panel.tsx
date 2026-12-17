import React, { useState, useEffect, useRef } from "react";
import { FileCode2 } from "lucide-react";
export function PatchPanel({
  id,
  source,
  version,
  zh,
  insert,
  pause,
}: {
  id: string;
  source: string;
  version: string;
  zh: boolean;
  insert?: (text: string) => void;
  pause?: () => void;
}) {
  const t = (a: string, b: string) => (zh ? b : a);
  const [data, set] = useState<{
      patch: string;
      head: string;
      base: string;
      limited: boolean;
    }>(),
    [status, note] = useState(""),
    [busy, wait] = useState(false);
  const pending = useRef<AbortController | null>(null);
  useEffect(() => () => pending.current?.abort(), []);
  async function load() {
    wait(true);
    note("");
    set(undefined);
    const ctl = new AbortController();
    pending.current = ctl;
    try {
      const r = await fetch("/source", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, source, version }),
        signal: ctl.signal,
      });
      if (!r.ok) throw Error();
      set(await r.json());
    } catch {
      note(
        t(
          "Unavailable or changed. Refresh and check GitHub.",
          "补丁不可用或版本变化，请刷新并核查 GitHub。",
        ),
      );
    } finally {
      wait(false);
    }
  }
  return (
    <details
      className="patch-panel"
      onToggle={(e) => {
        if (e.currentTarget.open) {
          pause?.();
          if (!insert && !data && !busy && !status) void load();
        }
      }}
    >
      <summary>
        <FileCode2 />{" "}
        {insert
          ? t("Review patch", "核对文件补丁")
          : t("View code changes · GitHub", "查看代码差异 · GitHub")}
      </summary>
      {insert && (
        <p>
          {t(
            "Fetch from GitHub on this Mac. Only manually inserted text enters your draft. Verify licensing before publishing.",
            "本机从 GitHub 获取。仅手动插入的内容进入草稿，发布前核对许可。",
          )}
        </p>
      )}
      {(insert || busy || status) && (
        <button disabled={busy} onClick={load}>
          {busy ? "…" : t("Fetch matching revision", "读取对应版本")}
        </button>
      )}
      {status}
      {data && (
        <>
          <small>
            {data.base.slice(0, 8)} → {data.head.slice(0, 8)}{" "}
            {data.limited ? t("Excerpt", "节选") : ""}
          </small>
          <pre>
            {data.patch.split("\n").map((line, i) => (
              <span
                key={i}
                className={
                  line.startsWith("+")
                    ? "plus"
                    : line.startsWith("-")
                      ? "minus"
                      : line.startsWith("@@")
                        ? "hunk"
                        : ""
                }
              >
                {line}
                {"\n"}
              </span>
            ))}
          </pre>
          {insert && (
            <button onClick={() => insert(data.patch)}>
              {t("Replace author excerpt", "替换作者代码片段")}
            </button>
          )}
        </>
      )}
    </details>
  );
}
