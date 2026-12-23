"use client";

import { spaceLatin } from "@/lib/agentos/text";
import { useMemo } from "react";
import { useRouter } from "next/navigation";
import {
  Button,
  Link as ArcoLink,
  Table,
  Tag,
  Tooltip,
  type TableColumnProps,
} from "@arco-design/web-react";
import { IconPlus } from "@arco-design/web-react/icon";
import { AgentNameLink } from "@/components/agentos/shared/agent-fields";
import { SectionCard } from "@/components/agentos/shared/section-card";
import { ListTableStatusDot, STATUS_DOT_COLOR } from "@/components/aiux/components/ListTableStatusDot";
import { LIST_TABLE_NO_DATA_ELEMENT } from "@/components/aiux/patterns/listTableNoDataElement";
import { formatCompact } from "@/lib/agentos/format";
import type { AgentRecord } from "@/lib/mock/agentos/agents";
import {
  API_KEY_QUOTA_RECORDS,
  getBoostTotal,
  getDefaultScopeStats,
  getEffectiveLimit,
  getRuleUsedTokens,
  getScopeTargetCandidates,
  QUOTA_EXCEED_LABEL,
  QUOTA_PERIOD_LABEL,
  type ApiKeyQuotaRecord,
  type QuotaRule,
  type QuotaScopeConfig,
  type QuotaTempBoost,
} from "@/lib/mock/agentos/usage";
import { QuotaProgressBar, TempBoostList } from "./quota-progress";

export function SpaceQuotaCard({
  scope,
  rule,
  onEdit,
  onBoost,
  onCancelBoost,
}: {
  scope: QuotaScopeConfig;
  rule: QuotaRule;
  onEdit: (rule: QuotaRule) => void;
  onBoost: (rule: QuotaRule) => void;
  onCancelBoost: (rule: QuotaRule, boost: QuotaTempBoost) => void;
}) {
  const used = getRuleUsedTokens(rule);
  const effectiveLimit = getEffectiveLimit(rule);
  const boostTotal = getBoostTotal(rule);

  return (
    <SectionCard
      title={scope.title}
      description={scope.description}
      extra={
        <div className="flex items-center gap-2">
          <Button type="secondary" onClick={() => onBoost(rule)}>
            临时加额
          </Button>
          <Button type="primary" onClick={() => onEdit(rule)}>
            编辑
          </Button>
        </div>
      }
    >
      <div className="flex flex-col gap-4">
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          <div className="min-w-0">
            <div className="text-[12px] leading-[18px] text-[color:var(--color-text-3)]">统计周期</div>
            <div className="mt-1 text-[16px] leading-6 font-semibold text-[color:var(--color-text-1)]">
              {QUOTA_PERIOD_LABEL[rule.period]}
            </div>
          </div>
          <div className="min-w-0">
            <div className="text-[12px] leading-[18px] text-[color:var(--color-text-3)]">配额上限</div>
            <div className="mt-1 text-[16px] leading-6 font-semibold text-[color:var(--color-text-1)] tabular-nums">
              {formatCompact(effectiveLimit)}
              {boostTotal > 0 ? (
                <span className="ml-1.5 text-[12px] font-normal text-[color:var(--color-text-3)]">
                  （基础 {formatCompact(rule.limit)}）
                </span>
              ) : null}
            </div>
          </div>
          <div className="min-w-0">
            <div className="text-[12px] leading-[18px] text-[color:var(--color-text-3)]">提醒线</div>
            <div className="mt-1 text-[16px] leading-6 font-semibold text-[color:var(--color-text-1)] tabular-nums">
              {rule.alertThreshold}%
            </div>
          </div>
          <div className="min-w-0">
            <div className="text-[12px] leading-[18px] text-[color:var(--color-text-3)]">用完后</div>
            <div className="mt-1 text-[16px] leading-6 font-semibold text-[color:var(--color-text-1)]">
              {QUOTA_EXCEED_LABEL[rule.onExceed]}
            </div>
          </div>
        </div>

        <div className="border-t border-[color:var(--color-border-1)] pt-4">
          <div className="mb-1.5 text-[13px] leading-[20px] text-[color:var(--color-text-3)]">当前已用</div>
          <QuotaProgressBar used={used} limit={effectiveLimit} alertThreshold={rule.alertThreshold} />
        </div>

        {rule.tempBoosts.length > 0 ? (
          <div className="flex flex-wrap items-center gap-3 border-t border-[color:var(--color-border-1)] pt-3">
            <span className="text-[13px] leading-[20px] text-[color:var(--color-text-3)]">生效中的临时加额</span>
            <TempBoostList boosts={rule.tempBoosts} onCancel={(boost) => onCancelBoost(rule, boost)} />
          </div>
        ) : null}
      </div>
    </SectionCard>
  );
}

export function DefaultAndOverridesCard({
  scope,
  defaultRule,
  overrides,
  allRules,
  agents,
  onAdd,
  onEdit,
  onDelete,
  onBoost,
  onCancelBoost,
}: {
  scope: QuotaScopeConfig;
  defaultRule: QuotaRule | undefined;
  overrides: QuotaRule[];
  allRules: QuotaRule[];
  agents: AgentRecord[];
  onAdd: (scope: QuotaScopeConfig) => void;
  onEdit: (scope: QuotaScopeConfig, rule: QuotaRule) => void;
  onDelete: (scope: QuotaScopeConfig, rule: QuotaRule) => void;
  onBoost: (rule: QuotaRule) => void;
  onCancelBoost: (rule: QuotaRule, boost: QuotaTempBoost) => void;
}) {
  const agentById = useMemo(() => new Map(agents.map((agent) => [agent.id, agent])), [agents]);
  const defaultStats = useMemo(
    () => getDefaultScopeStats(scope, allRules, agents),
    [scope, allRules, agents]
  );
  const totalCandidates = useMemo(
    () => getScopeTargetCandidates(scope, agents).length,
    [scope, agents]
  );
  const remainingAddableCount = totalCandidates - overrides.length;

  const columns: TableColumnProps<QuotaRule>[] = [
    {
      title: scope.itemLabel,
      width: 164,
      render: (_: unknown, row: QuotaRule) => {
        if (scope.key === "agent") {
          const agent = agentById.get(row.targetId);
          if (agent) return <AgentNameLink agent={agent} />;
        }
        return <span className="font-medium text-[color:var(--color-text-1)]">{row.targetName}</span>;
      },
    },
    {
      title: "配额",
      width: 128,
      render: (_: unknown, row: QuotaRule) => (
        <span className="whitespace-nowrap tabular-nums">
          {QUOTA_PERIOD_LABEL[row.period]} {formatCompact(row.limit)}
        </span>
      ),
    },
    {
      title: "提醒线",
      width: 76,
      render: (_: unknown, row: QuotaRule) => <span className="tabular-nums">{row.alertThreshold}%</span>,
    },
    {
      title: "用完后",
      width: 116,
      render: (_: unknown, row: QuotaRule) => QUOTA_EXCEED_LABEL[row.onExceed],
    },
    {
      title: "当前已用",
      width: 196,
      render: (_: unknown, row: QuotaRule) => (
        <QuotaProgressBar
          used={getRuleUsedTokens(row)}
          limit={getEffectiveLimit(row)}
          alertThreshold={row.alertThreshold}
          compact
        />
      ),
    },
    {
      title: "临时加额",
      width: 228,
      render: (_: unknown, row: QuotaRule) => (
        <TempBoostList boosts={row.tempBoosts} onCancel={(boost) => onCancelBoost(row, boost)} />
      ),
    },
    {
      title: "操作",
      width: 164,
      fixed: "right",
      render: (_: unknown, row: QuotaRule) => (
        <span className="service-manage-actions inline-flex items-center gap-3">
          <ArcoLink onClick={() => onEdit(scope, row)}>编辑</ArcoLink>
          <ArcoLink onClick={() => onBoost(row)}>临时加额</ArcoLink>
          <ArcoLink status="error" onClick={() => onDelete(scope, row)}>
            删除
          </ArcoLink>
        </span>
      ),
    },
  ];

  const addButton = (
    <Button
      type="primary"
      icon={<IconPlus />}
      disabled={remainingAddableCount <= 0}
      onClick={() => onAdd(scope)}
    >
      {scope.addButtonLabel ?? `添加${spaceLatin(scope.itemLabel)}配额`}
    </Button>
  );

  return (
    <SectionCard
      title={scope.title}
      description={scope.description}
      extra={
        remainingAddableCount <= 0 ? (
          <Tooltip content={`全部${spaceLatin(scope.itemLabel)}均已单独设置配额`}>{addButton}</Tooltip>
        ) : (
          addButton
        )
      }
    >
      <div className="flex min-w-0 flex-col gap-4">
        {defaultRule ? (
          <div className="flex flex-col gap-3 rounded-[4px] border border-[color:var(--yb-border-2)] bg-[color:var(--color-fill-1)] px-4 py-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex min-w-0 flex-wrap items-center gap-2">
                <Tag color="arcoblue" size="small">
                  默认值
                </Tag>
                <span className="text-[14px] leading-[22px] font-semibold text-[color:var(--color-text-1)]">
                  {scope.defaultTargetLabel ?? `未单独设置的${scope.itemLabel}`}
                </span>
                <span className="text-[12px] leading-[18px] text-[color:var(--color-text-3)]">
                  当前适用 {defaultStats.applicableCount} 个 · {QUOTA_PERIOD_LABEL[defaultRule.period]}{" "}
                  {formatCompact(getEffectiveLimit(defaultRule))} · 提醒线 {defaultRule.alertThreshold}% ·{" "}
                  {QUOTA_EXCEED_LABEL[defaultRule.onExceed]}
                </span>
              </div>
              <span className="service-manage-actions inline-flex shrink-0 items-center gap-3">
                <ArcoLink onClick={() => onEdit(scope, defaultRule)}>编辑</ArcoLink>
                <ArcoLink onClick={() => onBoost(defaultRule)}>临时加额</ArcoLink>
              </span>
            </div>

            {defaultStats.applicableCount > 0 || defaultRule.tempBoosts.length > 0 ? (
              <div className="flex flex-wrap items-center gap-4">
                {defaultStats.applicableCount > 0 ? (
                  <div className="min-w-[240px] flex-1">
                    <QuotaProgressBar
                      used={defaultStats.highestUsedTokens}
                      limit={getEffectiveLimit(defaultRule)}
                      alertThreshold={defaultRule.alertThreshold}
                      caption={`最高：${defaultStats.highestTargetName}`}
                      compact
                    />
                  </div>
                ) : null}
                {defaultRule.tempBoosts.length > 0 ? (
                  <TempBoostList
                    boosts={defaultRule.tempBoosts}
                    onCancel={(boost) => onCancelBoost(defaultRule, boost)}
                  />
                ) : null}
              </div>
            ) : null}
          </div>
        ) : null}

        <div className="min-w-0 overflow-x-auto">
          <Table<QuotaRule>
            className="service-manage-table service-manage-list-table--row48-flex"
            border={false}
            pagination={false}
            rowKey={(row) => row.id}
            noDataElement={LIST_TABLE_NO_DATA_ELEMENT}
            columns={columns}
            data={overrides}
            scroll={{ x: 1072 }}
          />
        </div>
      </div>
    </SectionCard>
  );
}

export function ReadonlyLinkCard({ scope }: { scope: QuotaScopeConfig }) {
  const router = useRouter();
  const manageHref = scope.manageHref ?? "/api-key";

  const columns: TableColumnProps<ApiKeyQuotaRecord>[] = [
    {
      title: "API Key 名称",
      width: 180,
      render: (_: unknown, row: ApiKeyQuotaRecord) => (
        <span className="font-medium text-[color:var(--color-text-1)]">{row.name}</span>
      ),
    },
    {
      title: "状态",
      width: 100,
      render: (_: unknown, row: ApiKeyQuotaRecord) => (
        <ListTableStatusDot
          color={row.status === "enabled" ? STATUS_DOT_COLOR.running : STATUS_DOT_COLOR.stopped}
          label={row.status === "enabled" ? "启用中" : "已禁用"}
        />
      ),
    },
    {
      title: "周期",
      width: 72,
      render: (_: unknown, row: ApiKeyQuotaRecord) =>
        row.period ? QUOTA_PERIOD_LABEL[row.period] : <span className="text-[color:var(--color-text-4)]">—</span>,
    },
    {
      title: "配额数量",
      width: 104,
      render: (_: unknown, row: ApiKeyQuotaRecord) =>
        row.limit ? (
          <span className="tabular-nums">{formatCompact(row.limit)}</span>
        ) : (
          <span className="text-[color:var(--color-text-4)]">未设置</span>
        ),
    },
    {
      title: "提醒线",
      width: 76,
      render: (_: unknown, row: ApiKeyQuotaRecord) =>
        row.alertThreshold ? (
          <span className="tabular-nums">{row.alertThreshold}%</span>
        ) : (
          <span className="text-[color:var(--color-text-4)]">—</span>
        ),
    },
    {
      title: "用完后",
      width: 104,
      render: (_: unknown, row: ApiKeyQuotaRecord) =>
        row.onExceed ? QUOTA_EXCEED_LABEL[row.onExceed] : <span className="text-[color:var(--color-text-4)]">—</span>,
    },
    {
      title: "当前已用",
      width: 210,
      render: (_: unknown, row: ApiKeyQuotaRecord) =>
        row.limit ? (
          <QuotaProgressBar
            used={row.usedTokens}
            limit={row.limit}
            alertThreshold={row.alertThreshold ?? 80}
            compact
          />
        ) : (
          <span className="text-[13px] text-[color:var(--color-text-2)] tabular-nums">
            {formatCompact(row.usedTokens)}
            <span className="ml-1.5 text-[12px] text-[color:var(--color-text-4)]">未设上限</span>
          </span>
        ),
    },
    {
      title: "操作",
      width: 170,
      fixed: "right",
      render: () => (
        <span className="service-manage-actions inline-flex items-center gap-3">
          <ArcoLink onClick={() => router.push(manageHref)}>
            {scope.readonlyHint ?? "在 API Key 管理里设置"}
          </ArcoLink>
        </span>
      ),
    },
  ];

  return (
    <SectionCard
      title={scope.title}
      description={scope.description}
      extra={
        <Button type="secondary" onClick={() => router.push(manageHref)}>
          {scope.manageLinkLabel ?? "去 API Key 管理"}
        </Button>
      }
    >
      <div className="min-w-0 overflow-x-auto">
        <Table<ApiKeyQuotaRecord>
          className="service-manage-table service-manage-list-table--row48-flex"
          border={false}
          pagination={false}
          rowKey={(row) => row.id}
          noDataElement={LIST_TABLE_NO_DATA_ELEMENT}
          columns={columns}
          data={API_KEY_QUOTA_RECORDS}
          scroll={{ x: 1000 }}
        />
      </div>
    </SectionCard>
  );
}
