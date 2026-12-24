"use client";

import { Button } from "@arco-design/web-react";
import { IconCopy } from "@arco-design/web-react/icon";
import { globalMessage } from "@/components/aiux/patterns/globalMessage";

function prettyText(value: string) {
  const trimmed = value.trim();
  if (!trimmed) return "—";
  try {
    return JSON.stringify(JSON.parse(trimmed), null, 2);
  } catch {
    return value;
  }
}

export function TraceCopyBlock({ text, label }: { text: string; label: string }) {
  const display = prettyText(text);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(display === "—" ? "" : display);
      globalMessage.ok("复制");
    } catch {
      globalMessage.fail("复制");
    }
  };

  return (
    <div className="flex min-w-0 items-start gap-2 rounded-[4px] bg-[color:var(--color-fill-2)] py-2 pr-2 pl-3">
      <pre className="max-h-56 min-w-0 flex-1 overflow-auto whitespace-pre-wrap break-words py-1 font-mono text-[13px] leading-[20px] text-[color:var(--color-text-1)]">
        {display}
      </pre>
      <Button
        type="text"
        size="small"
        icon={<IconCopy />}
        aria-label={`复制${label}`}
        className="!h-[22px] !w-[22px] shrink-0"
        onClick={() => void copy()}
      />
    </div>
  );
}
