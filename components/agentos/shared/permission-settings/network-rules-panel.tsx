"use client";

import { useEffect, useMemo, useState } from "react";
import { Input, Tag, Tooltip } from "@arco-design/web-react";
import { IconLock } from "@arco-design/web-react/icon";
import {
  inheritedActionHint,
  isActionLooser,
  NETWORK_MODE_OPTIONS,
  parseNetworkTargetLines,
  type NetworkPolicy,
  type NetworkTargetLineError,
  type PermissionAction,
} from "@/lib/agentos/permission-rules";
import { cn } from "@/lib/utils";

export interface NetworkRulesPanelProps {
  value: NetworkPolicy;
  inherited?: NetworkPolicy;
  readOnly?: boolean;
  disabled?: boolean;
  onChange: (next: NetworkPolicy) => void;
  onValidationChange?: (hasError: boolean) => void;
}

function TargetListEditor({
  title,
  placeholder,
  targets,
  forbiddenTargets,
  readOnly,
  disabled,
  onValidChange,
  onErrorsChange,
}: {
  title: string;
  placeholder: string;
  targets: string[];
  forbiddenTargets?: readonly string[];
  readOnly?: boolean;
  disabled?: boolean;
  onValidChange: (nextTargets: string[]) => void;
  onErrorsChange: (errors: NetworkTargetLineError[]) => void;
}) {
  const serialized = useMemo(() => targets.join("\n"), [targets]);
  const [draft, setDraft] = useState(serialized);
  const [lastSynced, setLastSynced] = useState(serialized);

  if (serialized !== lastSynced) {
    setDraft(serialized);
    setLastSynced(serialized);
  }

  const parsed = useMemo(
    () => parseNetworkTargetLines(draft, forbiddenTargets),
    [draft, forbiddenTargets]
  );

  useEffect(() => {
    onErrorsChange(parsed.errors);
  }, [parsed.errors, onErrorsChange]);

  const handleChange = (nextText: string) => {
    setDraft(nextText);
    const result = parseNetworkTargetLines(nextText, forbiddenTargets);
    if (result.errors.length === 0) {
      const nextSerialized = result.targets.join("\n");
      setLastSynced(nextSerialized);
      onValidChange(result.targets);
    }
  };

  const handleBlur = () => {
    if (parsed.errors.length === 0) {
      const normalizedText = parsed.targets.join("\n");
      setDraft(normalizedText);
      setLastSynced(normalizedText);
      onValidChange(parsed.targets);
    }
  };

  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[14px] leading-[22px] font-medium text-[color:var(--color-text-1)]">
          {title}
        </span>
        <span className="text-[12px] leading-[18px] text-[color:var(--color-text-3)] tabular-nums">
          有效 {parsed.targets.length} 条
        </span>
      </div>
      <Input.TextArea
        value={draft}
        disabled={readOnly || disabled}
        error={parsed.errors.length > 0}
        placeholder={placeholder}
        autoSize={{ minRows: 4, maxRows: 8 }}
        onChange={handleChange}
        onBlur={handleBlur}
      />
      <p className="text-[12px] leading-[18px] text-[color:var(--color-text-3)]">
        每行一个域名或 IP，失焦自动去空格、转小写并去重；不能包含协议、路径或端口。
      </p>
      {parsed.errors.length > 0 ? (
        <ul className="flex flex-col gap-0.5">
          {parsed.errors.map((err) => (
            <li
              key={`${err.line}-${err.message}`}
              className="text-[12px] leading-[18px] text-[color:rgb(var(--danger-6))]"
            >
              {err.message}
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

export function NetworkRulesPanel({
  value,
  inherited,
  readOnly = false,
  disabled = false,
  onChange,
  onValidationChange,
}: NetworkRulesPanelProps) {
  const locked = readOnly || disabled;
  const inheritedMode = inherited?.enabled ? inherited.mode : undefined;
  const inheritedDenyList = useMemo(
    () => (inherited?.enabled ? inherited.denyList : []),
    [inherited]
  );

  const [allowErrors, setAllowErrors] = useState<NetworkTargetLineError[]>([]);
  const [denyErrors, setDenyErrors] = useState<NetworkTargetLineError[]>([]);

  const showAllowList = value.mode === "ask" || value.mode === "deny";
  const showDenyList = value.mode === "allow" || value.mode === "ask";

  useEffect(() => {
    const hasAllowErr = showAllowList && allowErrors.length > 0;
    const hasDenyErr = showDenyList && denyErrors.length > 0;
    onValidationChange?.(hasAllowErr || hasDenyErr);
  }, [showAllowList, showDenyList, allowErrors, denyErrors, onValidationChange]);

  useEffect(() => {
    return () => {
      onValidationChange?.(false);
    };
  }, [onValidationChange]);

  const handleModeChange = (nextMode: PermissionAction) => {
    if (locked || isActionLooser(nextMode, inheritedMode)) return;
    onChange({ ...value, mode: nextMode });
  };

  return (
    <div className="flex min-w-0 flex-col gap-5">
      <div className="flex items-start gap-2.5 rounded-[4px] border border-[color:var(--yb-border-2)] bg-[color:var(--color-fill-1)] px-4 py-3 text-[13px] leading-[20px] text-[color:var(--color-text-2)]">
        <IconLock className="mt-0.5 shrink-0 text-[color:var(--color-text-3)]" style={{ fontSize: 15 }} />
        <span>内网地址始终不能访问（系统内置的规则不能修改）。</span>
      </div>

      <section className="flex min-w-0 flex-col gap-2.5">
        <h4 className="text-[14px] leading-[22px] font-semibold text-[color:var(--color-text-1)]">
          外网访问策略
        </h4>
        <div role="radiogroup" aria-label="外网访问策略" className="grid grid-cols-3 gap-3">
          {NETWORK_MODE_OPTIONS.map((opt) => {
            const selected = value.mode === opt.value;
            const looser = isActionLooser(opt.value, inheritedMode);
            const optionDisabled = locked || looser;
            const hint = inheritedMode ? inheritedActionHint(inheritedMode) : undefined;

            const card = (
              <button
                key={opt.value}
                type="button"
                role="radio"
                aria-checked={selected}
                disabled={optionDisabled}
                onClick={() => handleModeChange(opt.value)}
                className={cn(
                  "flex min-w-0 flex-col rounded-[4px] border px-4 py-3 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[color:rgb(var(--primary-6))]",
                  selected
                    ? "border-[color:rgb(var(--primary-6))] bg-[color:rgb(var(--primary-1))]"
                    : "border-[color:var(--yb-border-2)] bg-[color:var(--color-bg-2)]",
                  optionDisabled
                    ? "cursor-not-allowed bg-[color:var(--color-fill-1)]"
                    : !selected && "cursor-pointer hover:border-[color:rgb(var(--primary-4))]"
                )}
              >
                <span className="flex items-center justify-between gap-2">
                  <span
                    className={cn(
                      "text-[14px] leading-[22px] font-semibold",
                      looser ? "text-[color:var(--color-text-4)]" : "text-[color:var(--color-text-1)]"
                    )}
                  >
                    {opt.title}
                  </span>
                  {looser && hint ? (
                    <span className="shrink-0 text-[12px] leading-[18px] text-[color:var(--color-text-4)]">
                      {hint}
                    </span>
                  ) : null}
                </span>
                <span
                  className={cn(
                    "mt-1 block text-[13px] leading-[20px]",
                    looser ? "text-[color:var(--color-text-4)]" : "text-[color:var(--color-text-3)]"
                  )}
                >
                  {opt.description}
                </span>
              </button>
            );

            if (looser && hint) {
              return (
                <Tooltip key={opt.value} content={hint}>
                  <div className="flex min-w-0">{card}</div>
                </Tooltip>
              );
            }

            return card;
          })}
        </div>
      </section>

      {inheritedDenyList.length > 0 ? (
        <div className="flex flex-col gap-2 rounded-[4px] border border-[color:var(--yb-border-2)] bg-[color:var(--color-fill-1)] px-4 py-3">
          <span className="text-[13px] leading-[20px] font-medium text-[color:var(--color-text-2)]">
            上级已拒绝的域名 / IP（始终拦截，下层不可放行）
          </span>
          <div className="flex flex-wrap gap-1.5">
            {inheritedDenyList.map((target) => (
              <Tag key={target} size="small" color="red">
                {target}
              </Tag>
            ))}
          </div>
        </div>
      ) : null}

      <div
        className={cn(
          "grid min-w-0 gap-4",
          showAllowList && showDenyList ? "grid-cols-2" : "grid-cols-1"
        )}
      >
        {showAllowList ? (
          <TargetListEditor
            title="放行名单"
            placeholder={"每行一个域名或 IP，例如：\napi.github.com\n203.0.113.10"}
            targets={value.allowList}
            forbiddenTargets={inheritedDenyList}
            readOnly={readOnly}
            disabled={disabled}
            onValidChange={(nextTargets) => onChange({ ...value, allowList: nextTargets })}
            onErrorsChange={setAllowErrors}
          />
        ) : null}

        {showDenyList ? (
          <TargetListEditor
            title="拒绝名单"
            placeholder={"每行一个域名或 IP，例如：\npastebin.com\ntransfer.sh"}
            targets={value.denyList}
            readOnly={readOnly}
            disabled={disabled}
            onValidChange={(nextTargets) => onChange({ ...value, denyList: nextTargets })}
            onErrorsChange={setDenyErrors}
          />
        ) : null}
      </div>
    </div>
  );
}
