"use client";

import * as React from "react";
import { Check, ChevronDown } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "./popover";
import { cn } from "@/lib/utils";

interface SelectOption {
  value: string;
  label: string;
  icon?: React.ReactNode;
  description?: string;
  badge?: string;
  disabled?: boolean;
}

interface SelectProps {
  value?: string;
  onValueChange?: (value: string) => void;
  placeholder?: string;
  options: SelectOption[];
  className?: string;
  disabled?: boolean;
  ariaLabel?: string;
}

export function Select({
  value,
  onValueChange,
  placeholder = "请选择",
  options,
  className,
  disabled = false,
  ariaLabel,
}: SelectProps) {
  const [open, setOpen] = React.useState(false);
  const selectedOption = options.find((opt) => opt.value === value);

  return (
    <Popover open={open} onOpenChange={(next) => !disabled && setOpen(next)}>
      <PopoverTrigger asChild>
        <button
          type="button"
          disabled={disabled}
          aria-label={ariaLabel}
          className={cn(
            "flex h-9 w-full items-center justify-between rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs ring-offset-background placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50",
            className
          )}
        >
          <span className={cn("flex min-w-0 items-center gap-2", !selectedOption && "text-muted-foreground")}>
            {selectedOption?.icon}
            {selectedOption?.description ? <span className="min-w-0 text-left"><span className="block truncate">{selectedOption.label}</span><span className="block truncate text-xs font-normal text-slate-500">{selectedOption.description}</span></span> : <span className="truncate">{selectedOption ? selectedOption.label : placeholder}</span>}
          </span>
          <ChevronDown className="h-4 w-4 opacity-50" />
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-[var(--radix-popover-trigger-width)] p-1" align="start">
        <div className="max-h-[300px] overflow-auto">
          {options.map((option) => (
            <button
              key={option.value}
              type="button"
              disabled={option.disabled}
              onClick={() => {
                if (option.disabled) return;
                onValueChange?.(option.value);
                setOpen(false);
              }}
              className={cn(
                "relative flex w-full select-none items-center gap-2 rounded-sm px-2 py-2 text-sm outline-none",
                option.disabled
                  ? "cursor-not-allowed text-slate-300"
                  : "cursor-pointer hover:bg-accent hover:text-accent-foreground",
                !option.disabled && value === option.value && "bg-accent"
              )}
            >
              <span className="flex min-w-0 flex-1 items-center gap-2 text-left">
                {option.icon}
                {option.description ? <span className="min-w-0 flex-1"><span className="block truncate">{option.label}</span><span className="block text-xs leading-5 text-slate-500">{option.description}</span></span> : <span className="truncate">{option.label}</span>}
              </span>
              {option.badge ? <span className="shrink-0 rounded-full bg-slate-100 px-2 py-1 text-xs text-slate-500">{option.badge}</span> : null}
              {value === option.value && !option.disabled ? (
                <Check className="h-4 w-4 text-primary" />
              ) : null}
            </button>
          ))}
        </div>
      </PopoverContent>
    </Popover>
  );
}
