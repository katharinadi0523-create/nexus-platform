"use client";

import type { ReactNode } from "react";
import { Card } from "@arco-design/web-react";
import { cn } from "@/lib/utils";

/** 看板和详情页里的内容卡：标题在左，筛选或按钮在右。 */
export function SectionCard({
  title,
  description,
  extra,
  className,
  children,
}: {
  title?: ReactNode;
  description?: ReactNode;
  extra?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <Card bordered={false} className={cn("yb-content-card shrink-0", className)}>
      {title || extra ? (
        <div className="mb-4 flex min-h-8 min-w-0 flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-[16px] leading-6 font-semibold text-[color:var(--color-text-1)]">{title}</h2>
            {description ? (
              <p className="mt-1 text-[14px] leading-[22px] text-[color:var(--color-text-3)]">{description}</p>
            ) : null}
          </div>
          {extra}
        </div>
      ) : null}
      {children}
    </Card>
  );
}

export interface Metric {
  label: string;
  value: ReactNode;
  note?: ReactNode;
}

/** 一行指标，竖线分隔。 */
export function MetricRow({ metrics }: { metrics: Metric[] }) {
  return (
    <dl className="grid" style={{ gridTemplateColumns: `repeat(${metrics.length}, minmax(0, 1fr))` }}>
      {metrics.map((metric) => (
        <div
          key={metric.label}
          className="min-w-0 border-l border-[color:var(--yb-border-2)] px-4 first:border-l-0 first:pl-0"
        >
          <dt className="text-[14px] leading-[22px] text-[color:var(--color-text-3)]">{metric.label}</dt>
          <dd className="mt-1 text-[24px] leading-8 font-semibold text-[color:var(--color-text-1)] tabular-nums">
            {metric.value}
          </dd>
          {metric.note ? (
            <dd className="mt-1 text-[12px] leading-[18px] text-[color:var(--color-text-3)]">{metric.note}</dd>
          ) : null}
        </div>
      ))}
    </dl>
  );
}
