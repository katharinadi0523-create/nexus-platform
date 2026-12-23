"use client";

import { spaceLatin } from "@/lib/agentos/text";
import { useMemo, useState } from "react";
import { Modal } from "@arco-design/web-react";
import { IconInfoCircle } from "@arco-design/web-react/icon";
import { globalMessage } from "@/components/aiux/patterns/globalMessage";
import { useAgents } from "@/lib/agentos/agent-store";
import { formatCompact } from "@/lib/agentos/format";
import {
  addQuotaRule,
  addQuotaTempBoost,
  cancelQuotaTempBoost,
  QUOTA_SCOPES,
  removeQuotaRule,
  updateQuotaRule,
  useQuotaRules,
  type QuotaRule,
  type QuotaScopeConfig,
  type QuotaTempBoost,
} from "@/lib/mock/agentos/usage";
import { QuotaRuleDrawer, TempBoostDrawer } from "./quota-drawers";
import {
  DefaultAndOverridesCard,
  ReadonlyLinkCard,
  SpaceQuotaCard,
} from "./quota-scope-cards";

export function QuotaSettingsTab() {
  const agents = useAgents();
  const rules = useQuotaRules();

  const [drawerScope, setDrawerScope] = useState<QuotaScopeConfig | null>(null);
  const [editingRule, setEditingRule] = useState<QuotaRule | null>(null);
  const [boostRule, setBoostRule] = useState<QuotaRule | null>(null);

  const existingTargetIds = useMemo(() => {
    if (!drawerScope) return [];
    return rules
      .filter((rule) => rule.scope === drawerScope.key && !rule.isDefault)
      .map((rule) => rule.targetId);
  }, [drawerScope, rules]);

  const confirmDelete = (scope: QuotaScopeConfig, rule: QuotaRule) => {
    Modal.confirm({
      title: `确定要删除「${rule.targetName}」的配额设置吗？`,
      content: `删除后该${spaceLatin(scope.itemLabel)}将按${scope.title}默认值计算配额。`,
      okText: "确定",
      cancelText: "取消",
      onOk: () => {
        removeQuotaRule(rule.id);
        globalMessage.ok("删除");
      },
    });
  };

  const confirmCancelBoost = (rule: QuotaRule, boost: QuotaTempBoost) => {
    Modal.confirm({
      title: "确定要提前取消这条临时加额吗？",
      content: `取消后「${rule.targetName}」的临时额度 +${formatCompact(boost.amount)} 将立即失效。`,
      okText: "确定",
      cancelText: "取消",
      onOk: () => {
        cancelQuotaTempBoost(rule.id, boost.id);
        globalMessage.ok("取消");
      },
    });
  };

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <div className="flex items-start gap-2.5 rounded-[8px] border border-[color:var(--yb-border-2)] bg-[color:var(--color-fill-1)] px-4 py-3 text-[14px] leading-[22px] text-[color:var(--color-text-2)]">
        <IconInfoCircle className="mt-[3px] shrink-0 text-[color:rgb(var(--primary-6))]" style={{ fontSize: 16 }} />
        <p className="min-w-0">
          一次调用会同时计入命中的几条配额，哪条先用完哪条生效；各 Agent 与使用人的配额之和可以超过空间总上限；拦截只挡新任务，正在运行的任务会继续完成。
        </p>
      </div>

      {QUOTA_SCOPES.map((scope) => {
        if (scope.mode === "single") {
          const spaceRule = rules.find((rule) => rule.scope === scope.key);
          if (!spaceRule) return null;
          return (
            <SpaceQuotaCard
              key={scope.key}
              scope={scope}
              rule={spaceRule}
              onEdit={(rule) => {
                setDrawerScope(scope);
                setEditingRule(rule);
              }}
              onBoost={(rule) => setBoostRule(rule)}
              onCancelBoost={confirmCancelBoost}
            />
          );
        }

        if (scope.mode === "default-and-overrides") {
          const defaultRule = rules.find((rule) => rule.scope === scope.key && rule.isDefault);
          const overrides = rules.filter((rule) => rule.scope === scope.key && !rule.isDefault);
          return (
            <DefaultAndOverridesCard
              key={scope.key}
              scope={scope}
              defaultRule={defaultRule}
              overrides={overrides}
              allRules={rules}
              agents={agents}
              onAdd={(targetScope) => {
                setDrawerScope(targetScope);
                setEditingRule(null);
              }}
              onEdit={(targetScope, rule) => {
                setDrawerScope(targetScope);
                setEditingRule(rule);
              }}
              onDelete={confirmDelete}
              onBoost={(rule) => setBoostRule(rule)}
              onCancelBoost={confirmCancelBoost}
            />
          );
        }

        return <ReadonlyLinkCard key={scope.key} scope={scope} />;
      })}

      <QuotaRuleDrawer
        visible={Boolean(drawerScope)}
        scope={drawerScope}
        editingRule={editingRule}
        existingTargetIds={existingTargetIds}
        agents={agents}
        onClose={() => {
          setDrawerScope(null);
          setEditingRule(null);
        }}
        onSave={(payload) => {
          if (payload.editingId) {
            updateQuotaRule(payload.editingId, {
              period: payload.period,
              limit: payload.limit,
              alertThreshold: payload.alertThreshold,
              onExceed: payload.onExceed,
            });
          } else if (drawerScope) {
            addQuotaRule({
              scope: drawerScope.key,
              targetId: payload.targetId,
              targetName: payload.targetName,
              period: payload.period,
              limit: payload.limit,
              alertThreshold: payload.alertThreshold,
              onExceed: payload.onExceed,
            });
          }
        }}
      />

      <TempBoostDrawer
        visible={Boolean(boostRule)}
        rule={boostRule}
        onClose={() => setBoostRule(null)}
        onSubmit={(ruleId, input) => {
          addQuotaTempBoost(ruleId, input);
        }}
      />
    </div>
  );
}
