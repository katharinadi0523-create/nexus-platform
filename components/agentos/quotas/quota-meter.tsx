"use client";

import { Link as ArcoLink, Tooltip } from "@arco-design/web-react";
import { getItemTone, type QuotaResource, type QuotaTone } from "@/lib/mock/agentos/quotas";
import type { QuotaTempBoost } from "@/lib/mock/agentos/usage";
import { cn } from "@/lib/utils";

const BAR_COLOR: Record<QuotaTone, string> = {
  normal: "rgb(var(--primary-6))",
  warning: "rgb(var(--warning-6))",
  danger: "rgb(var(--danger-6))",
};

const TEXT_CLASS: Record<QuotaTone, string> = {
  normal: "text-[color:var(--color-text-2)]",
  warning: "text-[color:rgb(var(--warning-6))]",
  danger: "text-[color:rgb(var(--danger-6))]",
};

/** 用量条：到提醒线变黄，用完变红。 */
export function QuotaMeter({
  resource,
  used,
  limit,
  alertThreshold,
  note,
}: {
  resource: QuotaResource;
  used: number;
  limit: number;
  alertThreshold: number;
  note?: string;
}) {
  const percent = limit > 0 ? Math.round((used / limit) * 100) : 0;
  const tone = getItemTone(used, limit, alertThreshold);

  return (
    <div className="flex w-full min-w-0 flex-col gap-1">
      <div className="flex min-w-0 items-baseline justify-between gap-2 text-[12px] leading-[18px] tabular-nums">
        <span className="min-w-0 truncate text-[color:var(--color-text-2)]">
          {resource.format(used)} / {resource.format(limit)}
          {note ? <span className="text-[color:var(--color-text-3)]"> · {note}</span> : null}
        </span>
        <span className={cn("shrink-0 font-medium", TEXT_CLASS[tone])}>{percent}%</span>
      </div>
      <div
        className="h-1.5 w-full overflow-hidden rounded-full bg-[color:var(--color-fill-3)]"
        role="progressbar"
        aria-label={`${resource.title}用量`}
        aria-valuenow={Math.min(100, percent)}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div
          className="h-full rounded-full transition-[width] duration-200"
          style={{ width: `${Math.min(100, percent)}%`, backgroundColor: BAR_COLOR[tone] }}
        />
      </div>
    </div>
  );
}

export function QuotaBoosts({
  resource,
  boosts,
  onCancel,
}: {
  resource: QuotaResource;
  boosts: QuotaTempBoost[];
  onCancel: (boost: QuotaTempBoost) => void;
}) {
  if (boosts.length === 0) return <span>—</span>;
  return (
    <div className="flex min-w-0 flex-col gap-1">
      {boosts.map((boost) => (
        <span key={boost.id} className="flex items-center gap-2 text-[14px] leading-[22px] whitespace-nowrap">
          <Tooltip content={`原因：${boost.reason}`}>
            <span className="tabular-nums">
              +{resource.format(boost.amount)}，{boost.expiresAt.slice(5)} 到期
            </span>
          </Tooltip>
          <ArcoLink onClick={() => onCancel(boost)}>取消</ArcoLink>
        </span>
      ))}
    </div>
  );
}
