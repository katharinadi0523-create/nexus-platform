"use client";

import { useState } from "react";
import { ChevronDown, ChevronLeft, ChevronRight } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

interface SkillsPaginationProps {
  total: number;
  page: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  onPageSizeChange: (pageSize: number) => void;
  pageSizeOptions?: number[];
}

export function SkillsPagination({
  total,
  page,
  pageSize,
  onPageChange,
  onPageSizeChange,
  pageSizeOptions = [10, 20, 50],
}: SkillsPaginationProps) {
  const [jumpValue, setJumpValue] = useState("");
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const currentPage = Math.min(Math.max(1, page), totalPages);

  const buildPages = (): Array<number | "ellipsis-left" | "ellipsis-right"> => {
    if (totalPages <= 7) {
      return Array.from({ length: totalPages }, (_, index) => index + 1);
    }

    const pages: Array<number | "ellipsis-left" | "ellipsis-right"> = [1];
    const start = Math.max(2, currentPage - 1);
    const end = Math.min(totalPages - 1, currentPage + 1);

    if (start > 2) {
      pages.push("ellipsis-left");
    }
    for (let i = start; i <= end; i += 1) {
      pages.push(i);
    }
    if (end < totalPages - 1) {
      pages.push("ellipsis-right");
    }
    pages.push(totalPages);
    return pages;
  };

  const handleJump = () => {
    const parsed = Number.parseInt(jumpValue.trim(), 10);
    if (!Number.isNaN(parsed)) {
      const target = Math.min(Math.max(1, parsed), totalPages);
      onPageChange(target);
    }
    setJumpValue("");
  };

  return (
    <div className="flex flex-wrap items-center justify-end gap-2 pt-4 text-[14px]">
      <span className="mr-1 text-[12px] leading-[18px] text-[#292f42]">
        共{total}条
      </span>

      <button
        type="button"
        disabled={currentPage <= 1}
        onClick={() => onPageChange(currentPage - 1)}
        aria-label="上一页"
        className="inline-flex size-8 items-center justify-center rounded-[4px] text-[#292f42] transition-colors hover:bg-[#f5f7fc] disabled:cursor-not-allowed disabled:text-[#c3c7d4] disabled:hover:bg-transparent"
      >
        <ChevronLeft className="size-3.5" />
      </button>

      {buildPages().map((entry) => {
        if (entry === "ellipsis-left" || entry === "ellipsis-right") {
          return (
            <span
              key={entry}
              className="inline-flex size-8 items-center justify-center text-[13px] text-[#646c85]"
            >
              ...
            </span>
          );
        }

        const isActive = entry === currentPage;
        return (
          <button
            key={entry}
            type="button"
            onClick={() => onPageChange(entry)}
            className={cn(
              "inline-flex size-8 items-center justify-center rounded-[4px] text-[14px] tabular-nums transition-colors",
              isActive
                ? "bg-[#edf5ff] font-semibold text-[#184ff2]"
                : "font-medium text-[#292f42] hover:bg-[#f5f7fc]"
            )}
          >
            {entry}
          </button>
        );
      })}

      <button
        type="button"
        disabled={currentPage >= totalPages}
        onClick={() => onPageChange(currentPage + 1)}
        aria-label="下一页"
        className="inline-flex size-8 items-center justify-center rounded-[4px] text-[#292f42] transition-colors hover:bg-[#f5f7fc] disabled:cursor-not-allowed disabled:text-[#c3c7d4] disabled:hover:bg-transparent"
      >
        <ChevronRight className="size-3.5" />
      </button>

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            className="inline-flex h-8 items-center gap-1.5 rounded-[4px] border border-[#c3c7d4] bg-white px-3 text-[14px] text-[#292f42] transition-colors hover:border-[#9ca3b8]"
          >
            <span>{pageSize}条/页</span>
            <ChevronDown className="size-3.5 text-[#646c85]" />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="min-w-[96px]">
          {pageSizeOptions.map((option) => (
            <DropdownMenuItem
              key={option}
              onSelect={() => {
                onPageSizeChange(option);
                onPageChange(1);
              }}
              className={cn(
                "text-[13px]",
                option === pageSize && "font-semibold text-[#184ff2]"
              )}
            >
              {option}条/页
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>

      <div className="flex items-center gap-2">
        <span className="text-[14px] text-[#646c85]">前往</span>
        <input
          type="text"
          inputMode="numeric"
          value={jumpValue}
          onChange={(event) => setJumpValue(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              handleJump();
            }
          }}
          onBlur={handleJump}
          aria-label="跳转到页码"
          className="h-8 w-[44px] rounded-[4px] border border-[#c3c7d4] bg-white px-2 text-center text-[14px] text-[#292f42] outline-none focus:border-[#184ff2]"
        />
      </div>
    </div>
  );
}
