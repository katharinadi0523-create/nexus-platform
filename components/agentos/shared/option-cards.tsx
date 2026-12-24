"use client";

import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export interface OptionCard {
  value: string;
  title: string;
  description?: string;
  /** 放在标题上方，用来区分选项 */
  icon?: ReactNode;
  disabled?: boolean;
  /** 置灰时右上角的说明，如“后续支持” */
  badge?: string;
}

/** 卡片式单选。可以当表单控件用（受控的 value / onChange）。 */
export function OptionCards({
  options,
  value,
  onChange,
  columns = 3,
  ariaLabel,
}: {
  options: OptionCard[];
  value?: string;
  onChange?: (value: string) => void;
  columns?: number;
  ariaLabel?: string;
}) {
  return (
    <div
      role="radiogroup"
      aria-label={ariaLabel}
      className="grid gap-3"
      style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}
    >
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={selected}
            disabled={option.disabled}
            onClick={() => onChange?.(option.value)}
            className={cn(
              "flex min-w-0 flex-col rounded-[4px] border px-4 py-3 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[color:rgb(var(--primary-6))]",
              selected
                ? "border-[color:rgb(var(--primary-6))] bg-[color:rgb(var(--primary-1))]"
                : "border-[color:var(--yb-border-2)] bg-[color:var(--color-bg-2)]",
              option.disabled
                ? "cursor-not-allowed bg-[color:var(--color-fill-1)]"
                : !selected && "hover:border-[color:rgb(var(--primary-4))]"
            )}
          >
            {option.icon ? <span className={cn("mb-3 block", option.disabled && "opacity-50")}>{option.icon}</span> : null}
            <span className="flex items-center justify-between gap-2">
              <span
                className={cn(
                  "text-[14px] leading-[22px] font-semibold",
                  option.disabled ? "text-[color:var(--color-text-4)]" : "text-[color:var(--color-text-1)]"
                )}
              >
                {option.title}
              </span>
              {option.badge ? (
                <span className="shrink-0 text-[12px] leading-[18px] text-[color:var(--color-text-3)]">{option.badge}</span>
              ) : null}
            </span>
            {option.description ? (
              <span
                className={cn(
                  "mt-1 block text-[14px] leading-[22px]",
                  option.disabled ? "text-[color:var(--color-text-4)]" : "text-[color:var(--color-text-3)]"
                )}
              >
                {option.description}
              </span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}
