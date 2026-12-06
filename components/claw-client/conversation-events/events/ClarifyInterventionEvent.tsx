"use client";

import { useState } from "react";
import { MessageSquareMore } from "lucide-react";
import { cn } from "@/lib/utils";

export interface ClarifyInterventionEventProps {
  question: string;
  options: Array<{ value: string; label: string }>;
  answer?: string;
  waiting: boolean;
  onInteract?: () => void;
  onAnswer?: (value: string) => void;
}

export function ClarifyInterventionEvent({
  question,
  options,
  answer,
  waiting,
  onInteract,
  onAnswer,
}: ClarifyInterventionEventProps) {
  const [selected, setSelected] = useState<string | null>(null);
  const answered = options.find((option) => option.value === answer);

  if (answered) {
    return (
      <div className="my-1.5 rounded-[10px] border border-[#ebeef5] bg-[#f8f9fc] px-4 py-3 text-[13px]">
        <div className="flex items-center gap-2 text-[#292f42]">
          <MessageSquareMore className="h-4 w-4 shrink-0 text-[#646c85]" />
          <span className="font-medium">{question}</span>
        </div>
        <p className="mt-1 pl-6 text-[#646c85]">你选择了：{answered.label}</p>
      </div>
    );
  }

  return (
    <div className="my-1.5 rounded-[12px] border border-[#c9daf8] bg-[#edf5ff] px-4 py-3.5">
      <div className="flex items-center gap-2 text-[14px] font-semibold text-[#1e3a6e]">
        <MessageSquareMore className="h-4 w-4 shrink-0 text-[#184ff2]" />
        <span>{question}</span>
      </div>
      <div className="mt-3 grid gap-2">
        {options.map((option) => (
          <button
            key={option.value}
            type="button"
            disabled={!waiting}
            onClick={() => {
              if (selected === null) onInteract?.();
              setSelected(option.value);
            }}
            className={cn(
              "flex min-h-[38px] items-center rounded-[8px] border px-3 text-left text-[13px] font-medium text-[#1e3a6e] transition-colors",
              selected === option.value
                ? "border-[#184ff2]/50 bg-[#184ff2]/10"
                : "border-[#c9daf8] bg-white hover:border-[#9dbbf2]",
            )}
          >
            {option.label}
          </button>
        ))}
      </div>
      <div className="mt-3 flex justify-end gap-2">
        <button
          type="button"
          disabled={!waiting || selected === null}
          onClick={() => selected && onAnswer?.(selected)}
          className="rounded-[6px] bg-[#184ff2] px-3.5 py-1.5 text-[12px] font-medium text-white hover:bg-[#1442cc] disabled:opacity-40"
        >
          确认
        </button>
      </div>
    </div>
  );
}
