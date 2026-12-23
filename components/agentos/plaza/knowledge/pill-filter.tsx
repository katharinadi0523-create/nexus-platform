"use client";

import { cn } from "@/lib/utils";

/** 一行胶囊筛选，样式和插件广场一致。 */
export function PillFilter<Value extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: Value;
  options: { value: Value; label: string }[];
  onChange: (value: Value) => void;
}) {
  return (
    <div role="group" aria-label={label} className="flex min-w-0 flex-wrap gap-2">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={option.value === value}
          onClick={() => onChange(option.value)}
          className={cn(
            "h-[30px] cursor-pointer rounded-full px-3 text-[14px] leading-[22px] transition-colors focus-visible:outline-2 focus-visible:outline-[color:rgb(var(--primary-6))]",
            option.value === value
              ? "bg-[rgb(var(--primary-1))] text-[color:rgb(var(--primary-6))]"
              : "text-[color:var(--color-text-2)] hover:bg-[color:var(--color-fill-2)]"
          )}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
