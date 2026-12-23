"use client";

import type { ReactNode } from "react";

export interface Field {
  label: string;
  value: ReactNode;
  /** 占满一行 */
  wide?: boolean;
}

/** 详情页的“名称：值”列表。没有值显示一字线。 */
export function FieldList({ fields, columns = 2, labelWidth = 96 }: { fields: Field[]; columns?: number; labelWidth?: number }) {
  return (
    <dl className="grid gap-x-8 gap-y-3" style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}>
      {fields.map((field) => (
        <div key={field.label} className="flex min-w-0 gap-4" style={field.wide ? { gridColumn: "1 / -1" } : undefined}>
          <dt className="shrink-0 text-[14px] leading-[22px] text-[color:var(--color-text-3)]" style={{ width: labelWidth }}>
            {field.label}
          </dt>
          <dd className="min-w-0 flex-1 text-[14px] leading-[22px] break-words text-[color:var(--color-text-1)]">
            {field.value ?? "—"}
          </dd>
        </div>
      ))}
    </dl>
  );
}
