"use client";

import { useState } from "react";
import { Atom, ChevronDown, ChevronRight, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

export interface ThinkingEventProps {
  seconds: number;
  text: string;
  running: boolean;
  showConnector?: boolean;
  showTerminalDot?: boolean;
}

export function ThinkingEvent({
  seconds,
  text,
  running,
  showConnector = false,
  showTerminalDot = false,
}: ThinkingEventProps) {
  const [open, setOpen] = useState(false);
  const showContent = running ? Boolean(text) : open;

  return (
    <div className="relative">
      {showConnector || (running && showTerminalDot) ? (
        <span
          aria-hidden="true"
          className="absolute bottom-[6px] left-[9px] top-[22px] w-px bg-[#dfe2eb]"
        />
      ) : null}
      <button
        type="button"
        onClick={() => !running && setOpen((value) => !value)}
        className={cn(
          "flex items-center gap-2 py-[4px] text-left text-[13px] leading-5",
          running ? "cursor-default text-[#292f42]" : "text-[#646c85] hover:text-[#0f131f]",
        )}
      >
        <span className="relative z-10 flex h-5 w-5 shrink-0 items-center justify-center bg-white">
          {running ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin text-[#646c85]" />
          ) : (
            <Atom className="h-3.5 w-3.5 text-[#646c85]" aria-hidden="true" />
          )}
        </span>
        <span>{running ? "思考中..." : `思考完成，用时 ${seconds} 秒`}</span>
        {running ? (
          <ChevronDown className="h-3.5 w-3.5 text-[#9ca3b8]" />
        ) : open ? (
          <ChevronDown className="h-3.5 w-3.5 text-[#9ca3b8]" />
        ) : (
          <ChevronRight className="h-3.5 w-3.5 text-[#9ca3b8]" />
        )}
      </button>

      {showContent ? (
        <div className="mb-2 ml-7 mt-1 rounded-[10px] border border-[#ebeef5] bg-white px-4 py-3 text-[12.5px] leading-6 text-[#4a5169] whitespace-pre-line">
          {text}
        </div>
      ) : null}

      {running && showTerminalDot ? (
        <div className="flex h-5 items-center pl-[6px] pt-1">
          <span className="relative z-10 h-2 w-2 rounded-full bg-[#292f42]" />
        </div>
      ) : null}
    </div>
  );
}
