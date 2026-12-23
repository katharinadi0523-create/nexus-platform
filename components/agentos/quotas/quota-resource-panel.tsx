"use client";

import { useState } from "react";
import { Button, Link as ArcoLink, Modal, Radio } from "@arco-design/web-react";
import { IconPlus } from "@arco-design/web-react/icon";
import { DataTable } from "@/components/agentos/shared/data-table";
import { FieldList } from "@/components/agentos/shared/field-list";
import { SectionCard } from "@/components/agentos/shared/section-card";
import { globalMessage } from "@/components/aiux/patterns/globalMessage";
import { useAgents } from "@/lib/agentos/agent-store";
import {
  cancelQuotaItemBoost,
  getItemLimit,
  getItemUsed,
  getTargetUsed,
  listQuotaTargets,
  QUOTA_TARGET_SCOPES,
  quotaLimitText,
  removeQuotaItem,
  useQuotaItems,
  type QuotaItem,
  type QuotaResource,
  type QuotaTargetScope,
} from "@/lib/mock/agentos/quotas";
import type { QuotaTempBoost } from "@/lib/mock/agentos/usage";
import { QuotaBoostDrawer, QuotaItemDrawer, type QuotaDraft } from "./quota-drawers";
import { QuotaBoosts, QuotaMeter } from "./quota-meter";

export function QuotaResourcePanel({ resource }: { resource: QuotaResource }) {
  const agents = useAgents();
  const items = useQuotaItems().filter((item) => item.resource === resource.key);
  const [scope, setScope] = useState<QuotaTargetScope>(resource.scopes[0]);
  const [draft, setDraft] = useState<QuotaDraft | null>(null);
  const [boosting, setBoosting] = useState<QuotaItem | null>(null);

  const spaceItem = items.find((item) => item.scope === "space");
  const defaultItem = items.find((item) => item.scope === scope && item.isDefault);
  const overrides = items.filter((item) => item.scope === scope && !item.isDefault);
  const available = listQuotaTargets(scope, agents).filter(
    (target) => !overrides.some((item) => item.targetId === target.id)
  );
  const scopeText = QUOTA_TARGET_SCOPES[scope];
  const highest = defaultItem
    ? available
        .map((target) => ({ ...target, used: getTargetUsed(resource.key, scope, target.id, defaultItem.period) }))
        .sort((a, b) => b.used - a.used)[0]
    : undefined;

  const exceedText = (item: QuotaItem) => resource.exceed.find((option) => option.value === item.onExceed)?.title ?? "—";
  const limitText = (item: QuotaItem) => quotaLimitText(resource, item);

  const confirmDelete = (item: QuotaItem) =>
    Modal.confirm({
      title: `确定要删除「${item.targetName}」的配额吗？`,
      content: defaultItem
        ? `删除后改用默认值：${limitText(defaultItem)}。`
        : "删除后不再单独限制，只受空间总上限约束。",
      okText: "确定",
      cancelText: "取消",
      onOk: () => {
        removeQuotaItem(item);
        globalMessage.ok("删除");
      },
    });

  const confirmCancelBoost = (item: QuotaItem, boost: QuotaTempBoost) =>
    Modal.confirm({
      title: "确定要取消这次临时加额吗？",
      content: `取消后「${item.targetName}」的上限立即减少 ${resource.format(boost.amount)}。`,
      okText: "确定",
      cancelText: "取消",
      onOk: () => {
        cancelQuotaItemBoost(item, boost.id);
        globalMessage.ok("取消");
      },
    });

  return (
    <div className="flex min-w-0 flex-col gap-4">
      {spaceItem ? (
        <SectionCard
          title="本空间总上限"
          description={resource.description}
          extra={
            <div className="flex items-center gap-2">
              <Button type="secondary" onClick={() => setBoosting(spaceItem)}>
                临时加额
              </Button>
              <Button type="primary" onClick={() => setDraft({ item: spaceItem, scope: "space" })}>
                编辑
              </Button>
            </div>
          }
        >
          <div className="flex flex-col gap-4">
            <QuotaMeter
              resource={resource}
              used={getItemUsed(spaceItem)}
              limit={getItemLimit(spaceItem)}
              alertThreshold={spaceItem.alertThreshold}
              note={resource.usedLabel}
            />
            <FieldList
              columns={4}
              labelWidth={64}
              fields={[
                { label: "上限", value: limitText(spaceItem) },
                { label: "提醒线", value: `${spaceItem.alertThreshold}%` },
                { label: "到上限后", value: exceedText(spaceItem) },
                {
                  label: "临时加额",
                  value: (
                    <QuotaBoosts
                      resource={resource}
                      boosts={spaceItem.tempBoosts}
                      onCancel={(boost) => confirmCancelBoost(spaceItem, boost)}
                    />
                  ),
                },
              ]}
            />
          </div>
        </SectionCard>
      ) : null}

      <SectionCard
        title="分别设置"
        description="各项加起来可以超过空间总上限，实际用量仍受总上限约束。"
        extra={
          resource.scopes.length > 1 ? (
            <Radio.Group
              type="button"
              className="yb-radio-button-group"
              value={scope}
              onChange={(next: QuotaTargetScope) => setScope(next)}
              options={resource.scopes.map((value) => ({ value, label: `按${QUOTA_TARGET_SCOPES[value].inline}`.trim() }))}
            />
          ) : null
        }
      >
        <div className="flex min-w-0 flex-col gap-4">
          <div className="flex min-w-0 items-center gap-6 rounded-[4px] bg-[color:var(--color-fill-1)] px-4 py-3">
            <div className="min-w-0 flex-1 text-[14px] leading-[22px]">
              <div className="font-semibold text-[color:var(--color-text-1)]">
                {scopeText.defaultLabel}（{available.length} 个）
              </div>
              <div className="text-[color:var(--color-text-3)]">
                {defaultItem
                  ? `每个${scopeText.inline}${limitText(defaultItem)}，到 ${defaultItem.alertThreshold}% 提醒，到上限后${exceedText(defaultItem)}`
                  : "不单独限制，只受空间总上限约束"}
              </div>
            </div>
            {defaultItem && highest ? (
              <div className="w-[280px] shrink-0">
                <QuotaMeter
                  resource={resource}
                  used={highest.used}
                  limit={getItemLimit(defaultItem)}
                  alertThreshold={defaultItem.alertThreshold}
                  note={`最高：${highest.name}`}
                />
              </div>
            ) : null}
            {defaultItem ? (
              <ArcoLink className="shrink-0" onClick={() => setDraft({ item: defaultItem, scope })}>
                编辑默认值
              </ArcoLink>
            ) : null}
          </div>

          <DataTable<QuotaItem>
            key={scope}
            rows={overrides}
            rowKey={(row) => row.id}
            searchPlaceholder={`搜索${scopeText.inline}`.trim()}
            searchText={(row) => row.targetName}
            scrollX={1080}
            actions={
              <Button
                type="primary"
                icon={<IconPlus />}
                disabled={available.length === 0}
                onClick={() => setDraft({ scope, targets: available })}
              >
                单独设置
              </Button>
            }
            columns={[
              {
                title: scopeText.label,
                width: 180,
                render: (_: unknown, row) => (
                  <span className="font-medium text-[color:var(--color-text-1)]">{row.targetName}</span>
                ),
              },
              { title: "上限", width: 150, render: (_: unknown, row) => limitText(row) },
              {
                title: resource.usedLabel,
                width: 230,
                render: (_: unknown, row) => (
                  <QuotaMeter
                    resource={resource}
                    used={getItemUsed(row)}
                    limit={getItemLimit(row)}
                    alertThreshold={row.alertThreshold}
                  />
                ),
              },
              { title: "提醒线", width: 80, render: (_: unknown, row) => `${row.alertThreshold}%` },
              { title: "到上限后", width: 110, render: (_: unknown, row) => exceedText(row) },
              {
                title: "临时加额",
                width: 220,
                render: (_: unknown, row) => (
                  <QuotaBoosts resource={resource} boosts={row.tempBoosts} onCancel={(boost) => confirmCancelBoost(row, boost)} />
                ),
              },
              {
                title: "操作",
                width: 170,
                fixed: "right",
                render: (_: unknown, row) => (
                  <span className="service-manage-actions inline-flex items-center gap-3">
                    <ArcoLink onClick={() => setDraft({ item: row, scope })}>编辑</ArcoLink>
                    <ArcoLink onClick={() => setBoosting(row)}>临时加额</ArcoLink>
                    <ArcoLink status="error" onClick={() => confirmDelete(row)}>
                      删除
                    </ArcoLink>
                  </span>
                ),
              },
            ]}
          />
        </div>
      </SectionCard>

      <QuotaItemDrawer resource={resource} draft={draft} onClose={() => setDraft(null)} />
      <QuotaBoostDrawer resource={resource} item={boosting} onClose={() => setBoosting(null)} />
    </div>
  );
}
