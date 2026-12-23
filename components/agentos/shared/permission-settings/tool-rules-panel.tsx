"use client";

import { IconLock } from "@arco-design/web-react/icon";
import {
  BUILTIN_TOOL_RULES,
  inheritedActionHint,
  type PermissionAction,
  type ToolPolicy,
} from "@/lib/agentos/permission-rules";
import { ActionSelector } from "./action-selector";

export interface ToolRulesPanelProps {
  value: ToolPolicy;
  inherited?: ToolPolicy;
  readOnly?: boolean;
  disabled?: boolean;
  onChange: (next: ToolPolicy) => void;
}

export function ToolRulesPanel({
  value,
  inherited,
  readOnly = false,
  disabled = false,
  onChange,
}: ToolRulesPanelProps) {
  const handleActionChange = (ruleId: string, nextAction: PermissionAction) => {
    onChange({
      ...value,
      actions: {
        ...value.actions,
        [ruleId]: nextAction,
      },
    });
  };

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <div className="flex items-start gap-2.5 rounded-[4px] border border-[color:var(--yb-border-2)] bg-[color:var(--color-fill-1)] px-4 py-3 text-[13px] leading-[20px] text-[color:var(--color-text-2)]">
        <IconLock className="mt-0.5 shrink-0 text-[color:var(--color-text-3)]" style={{ fontSize: 15 }} />
        <span>资源查询和核心交互属于始终允许规则，系统内置的规则不能修改，不在此列出。</span>
      </div>

      <div className="min-w-0 rounded-[4px] border border-[color:var(--yb-border-2)]">
        <ul className="divide-y divide-[color:var(--color-border-1)]">
          {BUILTIN_TOOL_RULES.map((rule) => {
            const currentAction = value.actions[rule.id] ?? rule.defaultAction;
            const inheritedAction = inherited?.enabled
              ? inherited.actions[rule.id] ?? rule.defaultAction
              : undefined;
            const showInheritedBadge =
              inheritedAction === "deny" || inheritedAction === "ask";

            return (
              <li
                key={rule.id}
                className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[14px] leading-[22px] font-medium text-[color:var(--color-text-1)]">
                      {rule.name}
                    </span>
                    {showInheritedBadge ? (
                      <span className="text-[12px] leading-[18px] text-[color:var(--color-text-3)]">
                        {inheritedActionHint(inheritedAction)}
                      </span>
                    ) : null}
                  </div>
                  <p className="mt-0.5 text-[12px] leading-[18px] text-[color:var(--color-text-3)]">
                    {rule.description}
                  </p>
                </div>
                <ActionSelector
                  value={currentAction}
                  inheritedAction={inheritedAction}
                  readOnly={readOnly}
                  disabled={disabled}
                  ariaLabel={`${rule.name}审批策略`}
                  onChange={(nextAction) => handleActionChange(rule.id, nextAction)}
                />
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
