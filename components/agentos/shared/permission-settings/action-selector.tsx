"use client";

import { Select, Tooltip } from "@arco-design/web-react";
import { IconLock } from "@arco-design/web-react/icon";
import {
  inheritedActionHint,
  isActionLooser,
  PERMISSION_ACTIONS,
  type PermissionAction,
} from "@/lib/agentos/permission-rules";
import { cn } from "@/lib/utils";

export interface ActionSelectorProps {
  value: PermissionAction;
  onChange: (next: PermissionAction) => void;
  inheritedAction?: PermissionAction;
  readOnly?: boolean;
  disabled?: boolean;
  variant?: "segmented" | "select";
  ariaLabel?: string;
}

const ACTIVE_SEGMENT_STYLE: Record<PermissionAction, string> = {
  allow: "border-[color:rgb(var(--success-6))] bg-[color:rgb(var(--success-1))] text-[color:rgb(var(--success-6))] font-medium z-[1]",
  ask: "border-[color:rgb(var(--primary-6))] bg-[color:rgb(var(--primary-1))] text-[color:rgb(var(--primary-6))] font-medium z-[1]",
  deny: "border-[color:rgb(var(--danger-6))] bg-[color:rgb(var(--danger-1))] text-[color:rgb(var(--danger-6))] font-medium z-[1]",
};

export function ActionSelector({
  value,
  onChange,
  inheritedAction,
  readOnly = false,
  disabled = false,
  variant = "segmented",
  ariaLabel,
}: ActionSelectorProps) {
  const locked = readOnly || disabled;
  const hint = inheritedAction ? inheritedActionHint(inheritedAction) : undefined;

  if (variant === "select") {
    const allLockedByInherited = inheritedAction === "deny";
    return (
      <div className="inline-flex items-center gap-1.5">
        <Select
          size="small"
          value={value}
          disabled={locked}
          aria-label={ariaLabel}
          style={{ width: 112 }}
          onChange={(next) => onChange(next as PermissionAction)}
        >
          {PERMISSION_ACTIONS.map((opt) => {
            const looser = isActionLooser(opt.value, inheritedAction);
            return (
              <Select.Option key={opt.value} value={opt.value} disabled={looser}>
                {looser && hint ? (
                  <Tooltip content={hint} position="right">
                    <span className="block w-full text-[color:var(--color-text-4)]">{opt.label}</span>
                  </Tooltip>
                ) : (
                  opt.label
                )}
              </Select.Option>
            );
          })}
        </Select>
        {allLockedByInherited && hint ? (
          <Tooltip content={hint}>
            <span className="inline-flex shrink-0 text-[color:var(--color-text-4)]" aria-label={hint}>
              <IconLock style={{ fontSize: 13 }} />
            </span>
          </Tooltip>
        ) : null}
      </div>
    );
  }

  return (
    <div
      role="radiogroup"
      aria-label={ariaLabel}
      className="inline-flex shrink-0 items-center"
    >
      {PERMISSION_ACTIONS.map((opt, index) => {
        const selected = value === opt.value;
        const looser = isActionLooser(opt.value, inheritedAction);
        const optionDisabled = locked || looser;

        const button = (
          <button
            key={opt.value}
            type="button"
            role="radio"
            aria-checked={selected}
            disabled={optionDisabled}
            onClick={() => {
              if (!optionDisabled) onChange(opt.value);
            }}
            className={cn(
              "relative h-8 border px-3 text-[13px] leading-[20px] whitespace-nowrap transition-colors focus-visible:z-[2] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[color:rgb(var(--primary-6))]",
              index > 0 && "-ml-px",
              index === 0 && "rounded-l-[4px]",
              index === PERMISSION_ACTIONS.length - 1 && "rounded-r-[4px]",
              selected
                ? ACTIVE_SEGMENT_STYLE[opt.value]
                : "border-[color:var(--color-border-3)] bg-[color:var(--color-bg-2)] text-[color:var(--color-text-2)]",
              looser &&
                !selected &&
                "cursor-not-allowed border-[color:var(--color-border-2)] bg-[color:var(--color-fill-2)] text-[color:var(--color-text-4)]",
              locked && !looser && "cursor-not-allowed opacity-75",
              !optionDisabled && !selected && "cursor-pointer hover:border-[color:rgb(var(--primary-5))] hover:text-[color:rgb(var(--primary-6))] hover:z-[1]"
            )}
          >
            {opt.label}
          </button>
        );

        if (looser && hint) {
          return (
            <Tooltip key={opt.value} content={hint}>
              <span className="inline-flex">{button}</span>
            </Tooltip>
          );
        }

        return button;
      })}
    </div>
  );
}
