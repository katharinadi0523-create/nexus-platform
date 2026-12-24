"use client";

import type { ReactNode } from "react";
import { Radio } from "@arco-design/web-react";
import { IconRight } from "@arco-design/web-react/icon";
import { ListTableStatusDot, STATUS_DOT_COLOR } from "@/components/aiux/components/ListTableStatusDot";
import { EFFECT_LEVEL_LABEL, type EffectLevel } from "@/lib/agentos/effect-analysis";
import { formatCompact } from "@/lib/agentos/format";
import { OPERATIONS_RANGES, type OperationsRange } from "@/lib/mock/agentos/operations";
import { cn } from "@/lib/utils";

export function readRange(value: string | null): OperationsRange {
  return value === "7d" ? "7d" : "30d";
}

export function RangeSwitch({ value, onChange }: { value: OperationsRange; onChange: (value: OperationsRange) => void }) {
  return (
    <Radio.Group type="button" className="yb-radio-button-group" value={value} onChange={onChange}>
      {OPERATIONS_RANGES.map((item) => (
        <Radio key={item.value} value={item.value}>
          {item.label}
        </Radio>
      ))}
    </Radio.Group>
  );
}

export function formatTokens(value: number) {
  return formatCompact(Math.round(value));
}

export const formatDecimal = (value: number) => value.toLocaleString("zh-CN", { maximumFractionDigits: 1 });

export function formatGpuHours(value: number) {
  return `${formatDecimal(value)} 卡时`;
}

export function formatCpuHours(value: number) {
  return `${formatDecimal(value)} 核时`;
}

export function formatStorage(value: number) {
  return `${formatDecimal(value)} GB`;
}

export function formatCount(value: number) {
  return Math.round(value).toLocaleString("zh-CN");
}

export function formatScore(value: number | undefined) {
  return value === undefined ? "—" : value.toFixed(1);
}

export function changeText(current: number, previous: number) {
  if (previous <= 0) return "上一周期没有数据";
  const ratio = current / previous - 1;
  if (Math.abs(ratio) < 0.0005) return "和上一周期持平";
  return `较上一周期 ${ratio > 0 ? "+" : "−"}${(Math.abs(ratio) * 100).toFixed(1)}%`;
}

const LEVEL_COLOR: Record<EffectLevel, string> = {
  normal: STATUS_DOT_COLOR.success,
  attention: STATUS_DOT_COLOR.warning,
  abnormal: STATUS_DOT_COLOR.failed,
  nodata: STATUS_DOT_COLOR.stopped,
};

export function EffectLevelDot({ level }: { level: EffectLevel }) {
  return <ListTableStatusDot color={LEVEL_COLOR[level]} label={EFFECT_LEVEL_LABEL[level]} />;
}

export interface MetricOption {
  key: string;
  label: string;
  value: ReactNode;
  note: ReactNode;
}

/** 可以点选的一行指标，选中的那个决定下面看什么。 */
export function MetricSelector({
  options,
  value,
  onChange,
}: {
  options: MetricOption[];
  value: string;
  onChange: (key: string) => void;
}) {
  return (
    <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}>
      {options.map((option) => {
        const selected = option.key === value;
        return (
          <button
            key={option.key}
            type="button"
            aria-pressed={selected}
            onClick={() => onChange(option.key)}
            className={cn(
              "min-w-0 cursor-pointer rounded-[4px] border px-4 py-3 text-left transition-colors",
              "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[rgb(var(--primary-6))]",
              selected
                ? "border-[rgb(var(--primary-6))] bg-[rgb(var(--primary-1))]"
                : "border-transparent bg-transparent hover:bg-[color:var(--color-fill-1)]"
            )}
          >
            <span className="block text-[14px] leading-[22px] text-[color:var(--color-text-2)]">{option.label}</span>
            <span className="mt-1 block truncate text-[24px] leading-8 font-semibold text-[color:var(--color-text-1)] tabular-nums">
              {option.value}
            </span>
            <span className="mt-1 block text-[12px] leading-[18px] text-[color:var(--color-text-3)]">{option.note}</span>
          </button>
        );
      })}
    </div>
  );
}

export interface BreakdownItem {
  key: string;
  label: string;
  value: number;
  text: string;
  onClick?: () => void;
}

/** 横向条形，能点的行会继续下钻。 */
export function BreakdownBars({ items, emptyText = "暂无数据" }: { items: BreakdownItem[]; emptyText?: string }) {
  const max = Math.max(...items.map((item) => item.value), 0);
  if (items.length === 0) {
    return <p className="text-[14px] leading-[22px] text-[color:var(--color-text-3)]">{emptyText}</p>;
  }

  return (
    <ul className="flex flex-col gap-1">
      {items.map((item) => {
        const content = (
          <>
            <span className="flex min-w-0 items-center justify-between gap-3 text-[14px] leading-[22px]">
              <span className="min-w-0 truncate text-[color:var(--color-text-1)]">{item.label}</span>
              <span className="flex shrink-0 items-center gap-1 text-[color:var(--color-text-2)] tabular-nums">
                {item.text}
                {item.onClick ? <IconRight aria-hidden className="text-[12px] text-[color:var(--color-text-3)]" /> : null}
              </span>
            </span>
            <span className="mt-1 block h-2 rounded-[4px] bg-[color:var(--color-fill-2)]">
              <span
                className="block h-full rounded-[4px] bg-[#184ff2]"
                style={{ width: max > 0 ? `${Math.max(1, (item.value / max) * 100)}%` : 0 }}
              />
            </span>
          </>
        );
        return (
          <li key={item.key}>
            {item.onClick ? (
              <button
                type="button"
                onClick={item.onClick}
                className="block w-full cursor-pointer rounded-[4px] border-0 bg-transparent px-2 py-1.5 text-left hover:bg-[color:var(--color-fill-1)] focus-visible:outline-2 focus-visible:outline-[rgb(var(--primary-6))]"
              >
                {content}
              </button>
            ) : (
              <div className="px-2 py-1.5">{content}</div>
            )}
          </li>
        );
      })}
    </ul>
  );
}

/** 表格里的名称，点了在当前页下钻。 */
export function DrillName({ children, onClick }: { children: string; onClick: () => void }) {
  return (
    <button
      type="button"
      title={children}
      onClick={onClick}
      className="block max-w-full cursor-pointer truncate border-0 bg-transparent p-0 text-left text-[14px] leading-[22px] font-semibold text-[color:var(--color-text-1)] hover:text-[color:rgb(var(--primary-6))]"
    >
      {children}
    </button>
  );
}

export const TEXT_LINK_CLASS =
  "text-[14px] leading-[22px] text-[color:rgb(var(--primary-6))] no-underline hover:text-[color:rgb(var(--primary-5))]";
