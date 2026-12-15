"use client";

import { useState, type ReactNode } from "react";
import { ChevronDown, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { EventStatusIcon } from "../event-registry";

export interface SegmentGroupEventProps {
  segmentKey: string;
  header: string;
  icon: "ok" | "fail" | "running";
  running: boolean;
  defaultOpen?: boolean;
  children: ReactNode;
  afterHeader?: ReactNode;
}

export function SegmentGroupEvent({
  segmentKey,
  header,
  icon,
  running,
  defaultOpen = false,
  children,
  afterHeader,
}: SegmentGroupEventProps) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <div data-segment={segmentKey} className="py-0.5">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        className="flex w-full items-center gap-2 py-[4px] text-left"
      >
        <span className="flex h-5 w-5 shrink-0 items-center justify-center">
          <EventStatusIcon ok={icon !== "fail"} running={icon === "running"} variant="circle" />
        </span>
        <span
          className={cn(
            "min-w-0 truncate text-[13px] leading-5",
            running ? "font-medium text-[#292f42]" : "text-[#646c85]",
          )}
        >
          {header}
        </span>
        {open ? (
          <ChevronDown className="h-3.5 w-3.5 shrink-0 text-[#9ca3b8]" />
        ) : (
          <ChevronRight className="h-3.5 w-3.5 shrink-0 text-[#9ca3b8]" />
        )}
      </button>
      {afterHeader}
      {open ? <div className="mt-0.5 space-y-0.5 pl-7">{children}</div> : null}
    </div>
  );
}
