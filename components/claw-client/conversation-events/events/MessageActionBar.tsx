"use client";

import { useState } from "react";
import { Check, Copy, GitBranch, RotateCcw } from "lucide-react";
import { toast } from "sonner";

export interface MessageActionBarProps {
  copyText?: string;
  timestamp?: string;
  onRegenerate?: () => void;
  onBranch?: () => void;
}

/**
 * Figma `4895:187073` & `2301:47353`: 消息底部操作栏（复制、重新生成、分支/引用、时间戳）。
 */
export function MessageActionBar({
  copyText,
  timestamp = "今天 15:32",
  onRegenerate,
  onBranch,
}: MessageActionBarProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    if (!copyText) return;
    try {
      await navigator.clipboard.writeText(copyText);
      setCopied(true);
      toast.success("已复制回复内容");
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      toast.error("复制失败");
    }
  };

  return (
    <div className="flex items-center gap-2 pt-1 text-[#9ca3b8]">
      {copyText ? (
        <button
          type="button"
          onClick={() => void handleCopy()}
          aria-label="复制"
          title="复制"
          className="inline-flex h-6 w-6 items-center justify-center rounded-[4px] transition hover:bg-[#f5f7fc] hover:text-[#292f42]"
        >
          {copied ? <Check className="h-3.5 w-3.5 text-[#0cbf92]" /> : <Copy className="h-3.5 w-3.5" />}
        </button>
      ) : null}
      {onRegenerate ? (
        <button
          type="button"
          onClick={onRegenerate}
          aria-label="重新生成"
          title="重新生成"
          className="inline-flex h-6 w-6 items-center justify-center rounded-[4px] transition hover:bg-[#f5f7fc] hover:text-[#292f42]"
        >
          <RotateCcw className="h-3.5 w-3.5" />
        </button>
      ) : null}
      <button
        type="button"
        onClick={() => {
          if (onBranch) onBranch();
          else toast.info("已基于此回复创建分支会话");
        }}
        aria-label="创建分支"
        title="创建分支"
        className="inline-flex h-6 w-6 items-center justify-center rounded-[4px] transition hover:bg-[#f5f7fc] hover:text-[#292f42]"
      >
        <GitBranch className="h-3.5 w-3.5" />
      </button>
      <span className="ml-1 text-[11px] text-[#9ca3b8] tabular-nums">{timestamp}</span>
    </div>
  );
}
