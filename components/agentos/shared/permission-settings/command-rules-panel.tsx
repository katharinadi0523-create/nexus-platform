"use client";

import { useMemo, useRef, useState } from "react";
import { Button, Input, Select, Tag, Tooltip } from "@arco-design/web-react";
import { IconDelete, IconPlus, IconSearch } from "@arco-design/web-react/icon";
import {
  BUILTIN_COMMAND_RULES,
  inheritedActionHint,
  normalizeCustomCommandPattern,
  PERMISSION_ACTIONS,
  validateCustomCommandPattern,
  type CommandPolicy,
  type CustomCommandRule,
  type PermissionAction,
} from "@/lib/agentos/permission-rules";
import { ActionSelector } from "./action-selector";

export interface CommandRulesPanelProps {
  value: CommandPolicy;
  inherited?: CommandPolicy;
  readOnly?: boolean;
  disabled?: boolean;
  onChange: (next: CommandPolicy) => void;
}

export function CommandRulesPanel({
  value,
  inherited,
  readOnly = false,
  disabled = false,
  onChange,
}: CommandRulesPanelProps) {
  const locked = readOnly || disabled;
  const counterRef = useRef(1);

  const [keyword, setKeyword] = useState("");
  const [newPattern, setNewPattern] = useState("");
  const [newAction, setNewAction] = useState<PermissionAction>("ask");
  const [patternError, setPatternError] = useState<string | null>(null);

  const inheritedCustomMap = useMemo(() => {
    const map = new Map<string, CustomCommandRule>();
    if (!inherited?.enabled) return map;
    for (const item of inherited.customCommands) {
      map.set(normalizeCustomCommandPattern(item.pattern), item);
    }
    return map;
  }, [inherited]);

  const displayedCustomCommands = useMemo(() => {
    const existingKeys = new Set(
      value.customCommands.map((item) => normalizeCustomCommandPattern(item.pattern))
    );
    const extraInherited: CustomCommandRule[] = [];
    for (const [key, item] of inheritedCustomMap.entries()) {
      if (!existingKeys.has(key)) {
        extraInherited.push(item);
      }
    }
    return [...extraInherited, ...value.customCommands];
  }, [value.customCommands, inheritedCustomMap]);

  const filteredBuiltin = useMemo(() => {
    const q = keyword.trim().toLowerCase();
    if (!q) return BUILTIN_COMMAND_RULES;
    return BUILTIN_COMMAND_RULES.filter(
      (rule) =>
        rule.name.toLowerCase().includes(q) ||
        rule.description.toLowerCase().includes(q) ||
        rule.example.toLowerCase().includes(q)
    );
  }, [keyword]);

  const handleBuiltinChange = (ruleId: string, nextAction: PermissionAction) => {
    onChange({
      ...value,
      builtinActions: {
        ...value.builtinActions,
        [ruleId]: nextAction,
      },
    });
  };

  const handleAddCustom = () => {
    const err = validateCustomCommandPattern(
      newPattern,
      displayedCustomCommands.map((item) => item.pattern)
    );
    if (err) {
      setPatternError(err);
      return;
    }
    const id = `cmd-custom-${counterRef.current++}`;
    const nextItem: CustomCommandRule = {
      id,
      pattern: normalizeCustomCommandPattern(newPattern),
      action: newAction,
    };
    onChange({
      ...value,
      customCommands: [...displayedCustomCommands, nextItem],
    });
    setNewPattern("");
    setNewAction("ask");
    setPatternError(null);
  };

  const handleCustomActionChange = (item: CustomCommandRule, nextAction: PermissionAction) => {
    const key = normalizeCustomCommandPattern(item.pattern);
    onChange({
      ...value,
      customCommands: displayedCustomCommands.map((entry) =>
        normalizeCustomCommandPattern(entry.pattern) === key
          ? { ...entry, action: nextAction }
          : entry
      ),
    });
  };

  const handleDeleteCustom = (item: CustomCommandRule) => {
    const key = normalizeCustomCommandPattern(item.pattern);
    onChange({
      ...value,
      customCommands: displayedCustomCommands.filter(
        (entry) => normalizeCustomCommandPattern(entry.pattern) !== key
      ),
    });
  };

  return (
    <div className="flex min-w-0 flex-col gap-5">
      <div className="rounded-[4px] border border-[color:var(--yb-border-2)] bg-[color:var(--color-fill-1)] px-4 py-2.5 text-[13px] leading-[20px] text-[color:var(--color-text-2)]">
        未列出的命令默认按「默认询问」处理。内置命令规则仅可调整处理方式，不能删除。
      </div>

      <section className="flex min-w-0 flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h4 className="text-[14px] leading-[22px] font-semibold text-[color:var(--color-text-1)]">
              内置命令规则（{BUILTIN_COMMAND_RULES.length} 条）
            </h4>
            <p className="mt-0.5 text-[12px] leading-[18px] text-[color:var(--color-text-3)]">
              默认拒绝 12 条、默认询问 3 条、默认允许 1 条，均可按需调整为更严格档位。
            </p>
          </div>
          <Input
            value={keyword}
            onChange={setKeyword}
            allowClear
            prefix={<IconSearch />}
            placeholder="搜索规则名或示例命令"
            style={{ width: 220 }}
          />
        </div>

        <div className="min-w-0 rounded-[4px] border border-[color:var(--yb-border-2)]">
          {filteredBuiltin.length === 0 ? (
            <div className="px-4 py-6 text-center text-[13px] text-[color:var(--color-text-3)]">
              没有匹配的内置命令规则
            </div>
          ) : (
            <ul className="divide-y divide-[color:var(--color-border-1)]">
              {filteredBuiltin.map((rule) => {
                const currentAction = value.builtinActions[rule.id] ?? rule.defaultAction;
                const inheritedAction = inherited?.enabled
                  ? inherited.builtinActions[rule.id] ?? rule.defaultAction
                  : undefined;
                const showInheritedBadge =
                  inheritedAction === "deny" || inheritedAction === "ask";

                return (
                  <li
                    key={rule.id}
                    className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[14px] leading-[22px] font-medium text-[color:var(--color-text-1)]">
                          {rule.name}
                        </span>
                        <Tag size="small" color="gray">
                          内置
                        </Tag>
                        {showInheritedBadge ? (
                          <span className="text-[12px] leading-[18px] text-[color:var(--color-text-3)]">
                            {inheritedActionHint(inheritedAction)}
                          </span>
                        ) : null}
                      </div>
                      <p className="mt-0.5 text-[12px] leading-[18px] text-[color:var(--color-text-3)]">
                        {rule.description}
                      </p>
                      <div className="mt-1.5">
                        <code className="inline-block max-w-full break-all rounded bg-[color:var(--color-fill-2)] px-2 py-0.5 font-mono text-[12px] leading-[18px] text-[color:var(--color-text-2)]">
                          {rule.example}
                        </code>
                      </div>
                    </div>
                    <ActionSelector
                      value={currentAction}
                      inheritedAction={inheritedAction}
                      readOnly={readOnly}
                      disabled={disabled}
                      ariaLabel={`${rule.name}审批策略`}
                      onChange={(nextAction) => handleBuiltinChange(rule.id, nextAction)}
                    />
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </section>

      <section className="flex min-w-0 flex-col gap-3">
        <div>
          <h4 className="text-[14px] leading-[22px] font-semibold text-[color:var(--color-text-1)]">
            自定义命令
          </h4>
          <p className="mt-0.5 text-[12px] leading-[18px] text-[color:var(--color-text-3)]">
            按「程序名 + 参数前缀」匹配，独立的 <code className="font-mono">*</code> 只匹配一个参数，例如{" "}
            <code className="font-mono">git push</code>、<code className="font-mono">docker * alpine</code>。
          </p>
        </div>

        {!locked ? (
          <div className="flex flex-col gap-1.5 rounded-[4px] border border-[color:var(--yb-border-2)] bg-[color:var(--color-fill-1)] p-3">
            <div className="flex flex-wrap items-center gap-2">
              <Input
                value={newPattern}
                error={Boolean(patternError)}
                placeholder="输入命令模式，如 git push 或 docker * alpine"
                style={{ width: 280 }}
                onChange={(val) => {
                  setNewPattern(val);
                  if (patternError) setPatternError(null);
                }}
                onPressEnter={handleAddCustom}
              />
              <Select
                size="small"
                value={newAction}
                aria-label="新增命令审批策略"
                style={{ width: 112 }}
                onChange={(val) => setNewAction(val as PermissionAction)}
              >
                {PERMISSION_ACTIONS.map((opt) => (
                  <Select.Option key={opt.value} value={opt.value}>
                    {opt.label}
                  </Select.Option>
                ))}
              </Select>
              <Button type="primary" size="small" icon={<IconPlus />} onClick={handleAddCustom}>
                添加命令
              </Button>
            </div>
            {patternError ? (
              <p className="text-[12px] leading-[18px] text-[color:rgb(var(--danger-6))]">{patternError}</p>
            ) : null}
          </div>
        ) : null}

        <div className="min-w-0 rounded-[4px] border border-[color:var(--yb-border-2)]">
          {displayedCustomCommands.length === 0 ? (
            <div className="px-4 py-6 text-center text-[13px] text-[color:var(--color-text-3)]">
              暂未添加自定义命令规则
            </div>
          ) : (
            <ul className="divide-y divide-[color:var(--color-border-1)]">
              {displayedCustomCommands.map((item) => {
                const inheritedRule = inheritedCustomMap.get(
                  normalizeCustomCommandPattern(item.pattern)
                );
                const isInherited = Boolean(inheritedRule);
                return (
                  <li
                    key={item.id}
                    className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"
                  >
                    <div className="flex min-w-0 items-center gap-2">
                      <code className="rounded bg-[color:var(--color-fill-2)] px-2 py-0.5 font-mono text-[13px] text-[color:var(--color-text-1)]">
                        {item.pattern}
                      </code>
                      {isInherited ? (
                        <Tag size="small" color="arcoblue">
                          继承
                        </Tag>
                      ) : null}
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <ActionSelector
                        value={item.action}
                        inheritedAction={inheritedRule?.action}
                        readOnly={readOnly}
                        disabled={disabled}
                        ariaLabel={`${item.pattern}审批策略`}
                        onChange={(nextAction) => handleCustomActionChange(item, nextAction)}
                      />
                      {!locked ? (
                        isInherited ? (
                          <Tooltip content="上级规则不可删除">
                            <span className="inline-flex">
                              <Button
                                type="text"
                                size="mini"
                                icon={<IconDelete />}
                                aria-label="删除命令"
                                disabled
                              />
                            </span>
                          </Tooltip>
                        ) : (
                          <Button
                            type="text"
                            size="mini"
                            status="danger"
                            icon={<IconDelete />}
                            aria-label="删除命令"
                            onClick={() => handleDeleteCustom(item)}
                          />
                        )
                      ) : null}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </section>
    </div>
  );
}
