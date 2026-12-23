"use client";

import type { ReactNode } from "react";
import Image from "next/image";
import { ChevronDown, ChevronRight, Loader2, X } from "lucide-react";
import { MY_CLAW_BRAND_ICON_SRC, MY_CLAW_PRODUCT_NAME } from "@/lib/mock/my-claw/branding";
import { cn } from "@/lib/utils";

export interface TurnStatusHeaderProps {
  statusText: string;
  live: boolean;
  interrupted?: boolean;
  expanded: boolean;
  onToggle: () => void;
  /** 不传时用 Claw 的图标 */
  avatar?: ReactNode;
}

export function TurnStatusHeader({
  statusText,
  live,
  interrupted = false,
  expanded,
  onToggle,
  avatar,
}: TurnStatusHeaderProps) {
  return (
    <div className="border-b border-[#ebeef5] pb-2">
      <button
        type="button"
        data-status-line
        onClick={onToggle}
        className="flex w-full items-center gap-2.5 py-0.5 text-left text-[13px] transition-colors"
      >
        {avatar ?? (
          <Image
            src={MY_CLAW_BRAND_ICON_SRC}
            alt={MY_CLAW_PRODUCT_NAME}
            width={24}
            height={24}
            className="h-6 w-6 shrink-0 rounded-full object-contain"
          />
        )}
        <span className="inline-flex min-w-0 items-center gap-1.5">
          {live ? <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin text-[#184ff2]" /> : null}
          {interrupted ? <X className="h-3.5 w-3.5 shrink-0 text-[#e52e2d]" /> : null}
          <span className={cn(live ? "font-medium text-[#292f42]" : "text-[#646c85]")}>
            {statusText}
          </span>
          {expanded ? (
            <ChevronDown className="h-3.5 w-3.5 shrink-0 text-[#9ca3b8]" />
          ) : (
            <ChevronRight className="h-3.5 w-3.5 shrink-0 text-[#9ca3b8]" />
          )}
        </span>
      </button>
    </div>
  );
}
