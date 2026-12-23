"use client";

import { Button } from "@arco-design/web-react";
import { IconCopy } from "@arco-design/web-react/icon";
import { globalMessage } from "@/components/aiux/patterns/globalMessage";

/** 可复制的命令、配置或地址。 */
export function CopyBlock({ text, label }: { text: string; label: string }) {
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      globalMessage.ok("复制");
    } catch {
      globalMessage.fail("复制");
    }
  };

  return (
    <div className="flex min-w-0 items-start gap-2 rounded-[4px] bg-[color:var(--color-fill-2)] py-2 pr-2 pl-3">
      <pre className="min-w-0 flex-1 overflow-x-auto py-1 font-mono text-[13px] leading-[20px] text-[color:var(--color-text-1)]">
        {text}
      </pre>
      <Button type="text" size="small" icon={<IconCopy />} aria-label={`复制${label}`} onClick={() => void copy()} />
    </div>
  );
}
