"use client";

import { useMemo } from "react";
import { Link as ArcoLink } from "@arco-design/web-react";
import { DataTable } from "@/components/agentos/shared/data-table";
import { SectionCard } from "@/components/agentos/shared/section-card";
import { useAgents } from "@/lib/agentos/agent-store";
import {
  getItemLimit,
  getItemTone,
  getItemUsed,
  getTargetUsed,
  listQuotaTargets,
  QUOTA_RESOURCES,
  QUOTA_TARGET_SCOPES,
  useQuotaItems,
  type QuotaResource,
  type QuotaResourceKey,
} from "@/lib/mock/agentos/quotas";
import { QUOTA_PERIOD_LABEL } from "@/lib/mock/agentos/usage";
import { QuotaMeter } from "./quota-meter";

interface AttentionRow {
  id: string;
  resource: QuotaResource;
  target: string;
  scopeLabel: string;
  used: number;
  limit: number;
  alertThreshold: number;
  exceedTitle: string;
}

export function QuotaOverview({ onOpen }: { onOpen: (key: QuotaResourceKey) => void }) {
  const items = useQuotaItems();
  const agents = useAgents();

  const attention = useMemo(() => {
    const rows: AttentionRow[] = [];
    for (const resource of QUOTA_RESOURCES) {
      const own = items.filter((item) => item.resource === resource.key);
      for (const item of own) {
        const base = {
          resource,
          limit: getItemLimit(item),
          alertThreshold: item.alertThreshold,
          exceedTitle: resource.exceed.find((option) => option.value === item.onExceed)?.title ?? "—",
        };
        if (!item.isDefault) {
          rows.push({
            ...base,
            id: item.id,
            target: item.targetName,
            scopeLabel: item.scope === "space" ? "空间" : QUOTA_TARGET_SCOPES[item.scope].label,
            used: getItemUsed(item),
          });
          continue;
        }
        if (item.scope === "space") continue;
        const scope = item.scope;
        const overridden = own.filter((other) => other.scope === scope && !other.isDefault).map((other) => other.targetId);
        for (const target of listQuotaTargets(scope, agents)) {
          if (overridden.includes(target.id)) continue;
          rows.push({
            ...base,
            id: `${item.id}-${target.id}`,
            target: target.name,
            scopeLabel: QUOTA_TARGET_SCOPES[scope].label,
            used: getTargetUsed(resource.key, scope, target.id, item.period),
          });
        }
      }
    }
    return rows
      .filter((row) => getItemTone(row.used, row.limit, row.alertThreshold) !== "normal")
      .sort((a, b) => b.used / b.limit - a.used / a.limit);
  }, [items, agents]);

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <SectionCard title="本空间" description="一次运行会同时计入空间、智能体、使用人和 API Key 的配额，哪条先到上限哪条生效。">
        <div className="grid grid-cols-3 gap-x-8 gap-y-6">
          {QUOTA_RESOURCES.map((resource) => {
            const item = items.find((entry) => entry.resource === resource.key && entry.scope === "space");
            if (!item) return null;
            return (
              <div key={resource.key} className="flex min-w-0 flex-col gap-2">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-[14px] leading-[22px] font-semibold text-[color:var(--color-text-1)]">
                    {resource.title}
                    <span className="ml-2 font-normal text-[color:var(--color-text-3)]">
                      {item.period ? QUOTA_PERIOD_LABEL[item.period] : resource.usedLabel}
                    </span>
                  </h3>
                  <ArcoLink onClick={() => onOpen(resource.key)}>设置</ArcoLink>
                </div>
                <QuotaMeter
                  resource={resource}
                  used={getItemUsed(item)}
                  limit={getItemLimit(item)}
                  alertThreshold={item.alertThreshold}
                />
              </div>
            );
          })}
        </div>
      </SectionCard>

      <SectionCard title={`需要留意（${attention.length}）`} description="用量到了提醒线，或者已经用完的配额。">
        <DataTable<AttentionRow>
          rows={attention}
          rowKey={(row) => row.id}
          searchPlaceholder="搜索名称"
          searchText={(row) => `${row.target} ${row.resource.title}`}
          columns={[
            {
              title: "名称",
              width: 200,
              render: (_: unknown, row) => <span className="font-medium text-[color:var(--color-text-1)]">{row.target}</span>,
            },
            { title: "对象", dataIndex: "scopeLabel", width: 100 },
            { title: "资源", width: 90, render: (_: unknown, row) => row.resource.title },
            {
              title: "用量",
              width: 280,
              render: (_: unknown, row) => (
                <QuotaMeter resource={row.resource} used={row.used} limit={row.limit} alertThreshold={row.alertThreshold} />
              ),
            },
            { title: "到上限后", dataIndex: "exceedTitle", width: 110 },
            {
              title: "操作",
              width: 100,
              fixed: "right",
              render: (_: unknown, row) => (
                <span className="service-manage-actions inline-flex items-center gap-3">
                  <ArcoLink onClick={() => onOpen(row.resource.key)}>去设置</ArcoLink>
                </span>
              ),
            },
          ]}
        />
      </SectionCard>
    </div>
  );
}
