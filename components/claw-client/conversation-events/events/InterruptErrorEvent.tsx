"use client";

import { AlertCircle } from "lucide-react";

export interface InterruptErrorEventProps {
  message: string;
  onRetry?: () => void;
}

export function InterruptErrorEvent({ message, onRetry }: InterruptErrorEventProps) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-[10px] border border-red-100 bg-red-50/70 px-4 py-2.5 text-[13px] text-[#e52e2d]">
      <div className="flex min-w-0 items-center gap-2">
        <AlertCircle className="h-4 w-4 shrink-0" />
        <span className="truncate">{message}</span>
      </div>
      {onRetry ? (
        <button
          type="button"
          onClick={onRetry}
          className="shrink-0 rounded-[6px] border border-red-200 bg-white px-2.5 py-1 text-[12px] font-medium text-[#e52e2d] transition hover:bg-red-50"
        >
          重试
        </button>
      ) : null}
    </div>
  );
}
