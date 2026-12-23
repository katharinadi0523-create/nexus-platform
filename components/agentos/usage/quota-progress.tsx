"use client";

import { Link as ArcoLink, Tooltip } from "@arco-design/web-react";
import { formatCompact } from "@/lib/agentos/format";
import { formatBoostBadge, type QuotaTempBoost } from "@/lib/mock/agentos/usage";
import { cn } from "@/lib/utils";

export type QuotaHealthTone = "normal" | "warning" | "danger";

export function getQuotaTone(used: number, limit: number, alertThreshold: number): QuotaHealthTone {
  if (limit <= 0) return "normal";
  const pct = (used / limit) * 100;
  if (pct >= 100) return "danger";
  if (pct >= alertThreshold) return "warning";
  return "normal";
}

const BAR_COLOR: Record<QuotaHealthTone, string> = {
  normal: "rgb(var(--primary-6))",
  warning: "rgb(var(--warning-6))",
  danger: "rgb(var(--danger-6))",
};

const TEXT_COLOR: Record<QuotaHealthTone, string> = {
  normal: "text-[color:var(--color-text-2)]",
  warning: "text-[color:rgb(var(--warning-6))]",
  danger: "text-[color:rgb(var(--danger-6))]",
};

export function QuotaProgressBar({
  used,
  limit,
  alertThreshold = 80,
  caption,
  compact = false,
  className,
}: {
  used: number;
  limit: number;
  alertThreshold?: number;
  caption?: string;
  compact?: boolean;
  className?: string;
}) {
  const ratio = limit > 0 ? used / limit : 0;
  const percent = Math.round(ratio * 100);
  const clampedWidth = Math.min(100, Math.max(0, ratio * 100));
  const tone = getQuotaTone(used, limit, alertThreshold);

  return (
    <div className={cn("flex w-full min-w-0 flex-col", compact ? "gap-1" : "gap-1.5", className)}>
      <div className="flex min-w-0 items-baseline justify-between gap-2 text-[12px] leading-[18px] tabular-nums">
        <span className="min-w-0 truncate text-[color:var(--color-text-2)]">
          {formatCompact(used)} / {formatCompact(limit)}
          {caption ? <span className="text-[color:var(--color-text-3)]"> · {caption}</span> : null}
        </span>
        <span className={cn("shrink-0 font-medium", TEXT_COLOR[tone])}>{percent}%</span>
      </div>
      <div
        className="h-1.5 w-full overflow-hidden rounded-full bg-[color:var(--color-fill-3)]"
        role="progressbar"
        aria-valuenow={percent}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div
          className="h-full rounded-full transition-[width] duration-200"
          style={{ width: `${clampedWidth}%`, backgroundColor: BAR_COLOR[tone] }}
        />
      </div>
    </div>
  );
}

export function TempBoostList({
  boosts,
  onCancel,
}: {
  boosts: QuotaTempBoost[];
  onCancel?: (boost: QuotaTempBoost) => void;
}) {
  if (boosts.length === 0) {
    return <span className="text-[14px] leading-[22px] text-[color:var(--color-text-4)]">—</span>;
  }

  return (
    <div className="flex min-w-0 flex-wrap items-center gap-1.5">
      {boosts.map((boost) => (
        <span
          key={boost.id}
          className="inline-flex max-w-full items-center gap-1.5 rounded-[4px] border border-[color:rgb(var(--primary-2))] bg-[color:rgb(var(--primary-1))] px-2 py-0.5 text-[12px] leading-[18px] text-[color:rgb(var(--primary-6))]"
        >
          <Tooltip content={`原因：${boost.reason}（${boost.createdAt} 添加）`}>
            <span className="truncate tabular-nums">{formatBoostBadge(boost)}</span>
          </Tooltip>
          {onCancel ? (
            <ArcoLink
              className="!text-[12px] !leading-[18px] shrink-0"
              onClick={() => onCancel(boost)}
            >
              取消
            </ArcoLink>
          ) : null}
        </span>
      ))}
    </div>
  );
}
