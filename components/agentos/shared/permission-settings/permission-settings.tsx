"use client";

import { useState } from "react";
import { Alert, Switch } from "@arco-design/web-react";
import {
  APPROVAL_MODE_OPTIONS,
  PERMISSION_CATEGORIES,
  type ApprovalMode,
  type PermissionCategoryKey,
  type PermissionConfig,
} from "@/lib/agentos/permission-rules";
import { OptionCards } from "@/components/agentos/shared/option-cards";
import { cn } from "@/lib/utils";
import { CommandRulesPanel } from "./command-rules-panel";
import { FileRulesPanel } from "./file-rules-panel";
import { NetworkRulesPanel } from "./network-rules-panel";
import { ToolRulesPanel } from "./tool-rules-panel";

export interface PermissionSettingsProps {
  value: PermissionConfig;
  onChange: (next: PermissionConfig) => void;
  readOnly?: boolean;
  showApprovalMode?: boolean;
  inherited?: PermissionConfig;
  categories?: PermissionCategoryKey[];
  onValidationChange?: (hasError: boolean) => void;
}

const DEFAULT_CATEGORIES: PermissionCategoryKey[] = ["file", "command", "tool", "network"];

export function PermissionSettings({
  value,
  onChange,
  readOnly = false,
  showApprovalMode = false,
  inherited,
  categories = DEFAULT_CATEGORIES,
  onValidationChange,
}: PermissionSettingsProps) {
  const visibleCategories = PERMISSION_CATEGORIES.filter((item) => categories.includes(item.key));
  const [selectedCategory, setSelectedCategory] = useState<PermissionCategoryKey>(
    visibleCategories[0]?.key ?? "file"
  );

  const activeCategory: PermissionCategoryKey = visibleCategories.some(
    (item) => item.key === selectedCategory
  )
    ? selectedCategory
    : (visibleCategories[0]?.key ?? "file");

  const activeMeta = visibleCategories.find((item) => item.key === activeCategory) ?? PERMISSION_CATEGORIES[0];

  const isFullAccess = showApprovalMode && value.approvalMode === "full";
  const allFourDisabled =
    !value.file.enabled &&
    !value.command.enabled &&
    !value.tool.enabled &&
    !value.network.enabled;

  const isCategoryEnabled = (key: PermissionCategoryKey): boolean => value[key].enabled;

  const toggleCategory = (key: PermissionCategoryKey, checked: boolean) => {
    if (readOnly) return;
    if (key === "file") {
      onChange({ ...value, file: { ...value.file, enabled: checked } });
    } else if (key === "command") {
      onChange({ ...value, command: { ...value.command, enabled: checked } });
    } else if (key === "tool") {
      onChange({ ...value, tool: { ...value.tool, enabled: checked } });
    } else {
      onChange({ ...value, network: { ...value.network, enabled: checked } });
    }
  };

  return (
    <div className="flex min-w-0 flex-col gap-4">
      {showApprovalMode ? (
        <OptionCards
          columns={2}
          ariaLabel="审批模式"
          value={value.approvalMode}
          onChange={(next) => {
            if (readOnly) return;
            onChange({ ...value, approvalMode: next as ApprovalMode });
          }}
          options={APPROVAL_MODE_OPTIONS.map((opt) => ({
            value: opt.value,
            title: opt.title,
            description: opt.description,
            disabled: readOnly,
          }))}
        />
      ) : null}

      {isFullAccess ? (
        <Alert
          type="warning"
          content="当前已开启「完整的访问权限」，文件、命令、工具、网络四类安全设置不生效。"
        />
      ) : (
        <>
          <p className="text-[14px] leading-[22px] text-[color:var(--color-text-3)]">
            四类各自判断，取最严的一个。系统内置的规则始终生效，不在这里列出。
          </p>

          {allFourDisabled ? (
            <Alert
              type="warning"
              content="文件、命令、工具、网络四类总开关均已关闭，当前等于全部放行，请确认安全风险。"
            />
          ) : null}

          <div className="flex min-w-0 overflow-hidden rounded-[4px] border border-[color:var(--yb-border-2)] bg-[color:var(--color-bg-2)]">
            <nav
              aria-label="安全规则分类"
              className="w-[172px] shrink-0 border-r border-[color:var(--yb-border-2)] bg-[color:var(--color-fill-1)] p-2"
            >
              <ul className="flex flex-col gap-1">
                {visibleCategories.map((cat) => {
                  const active = cat.key === activeCategory;
                  const enabled = isCategoryEnabled(cat.key);
                  return (
                    <li key={cat.key}>
                      <button
                        type="button"
                        onClick={() => setSelectedCategory(cat.key)}
                        className={cn(
                          "flex w-full cursor-pointer items-center justify-between gap-2 rounded-[4px] px-3 py-2.5 text-left text-[14px] leading-[22px] transition-colors",
                          active
                            ? "bg-[color:rgb(var(--primary-1))] font-semibold text-[color:rgb(var(--primary-6))]"
                            : "text-[color:var(--color-text-2)] hover:bg-[color:var(--color-fill-2)]"
                        )}
                      >
                        <span>{cat.label}</span>
                        <span
                          className={cn(
                            "text-[12px] leading-[18px] font-normal",
                            enabled
                              ? "text-[color:rgb(var(--success-6))]"
                              : "text-[color:var(--color-text-4)]"
                          )}
                        >
                          {enabled ? "已开启" : "已关闭"}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </nav>

            <div className="flex min-w-0 flex-1 flex-col gap-4 p-5">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[color:var(--color-border-1)] pb-3">
                <div className="min-w-0">
                  <h3 className="text-[15px] leading-[22px] font-semibold text-[color:var(--color-text-1)]">
                    {activeMeta.label}安全规则
                  </h3>
                  <p className="mt-0.5 text-[13px] leading-[20px] text-[color:var(--color-text-3)]">
                    {activeMeta.description}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <span className="text-[13px] leading-[20px] text-[color:var(--color-text-2)]">
                    {isCategoryEnabled(activeCategory) ? "总开关已开启" : "总开关已关闭"}
                  </span>
                  <Switch
                    checked={isCategoryEnabled(activeCategory)}
                    disabled={readOnly}
                    aria-label={`${activeMeta.label}总开关`}
                    onChange={(checked) => toggleCategory(activeCategory, checked)}
                  />
                </div>
              </div>

              {!isCategoryEnabled(activeCategory) ? (
                <Alert
                  type="info"
                  content={`已关闭「${activeMeta.label}」类检查，当前该类调用将直接放行。`}
                />
              ) : null}

              <div className={cn(!isCategoryEnabled(activeCategory) && "opacity-60")}>
                {activeCategory === "file" ? (
                  <FileRulesPanel
                    value={value.file}
                    inherited={inherited?.file}
                    readOnly={readOnly}
                    disabled={!value.file.enabled}
                    onChange={(nextFile) => onChange({ ...value, file: nextFile })}
                  />
                ) : null}

                {activeCategory === "command" ? (
                  <CommandRulesPanel
                    value={value.command}
                    inherited={inherited?.command}
                    readOnly={readOnly}
                    disabled={!value.command.enabled}
                    onChange={(nextCommand) => onChange({ ...value, command: nextCommand })}
                  />
                ) : null}

                {activeCategory === "tool" ? (
                  <ToolRulesPanel
                    value={value.tool}
                    inherited={inherited?.tool}
                    readOnly={readOnly}
                    disabled={!value.tool.enabled}
                    onChange={(nextTool) => onChange({ ...value, tool: nextTool })}
                  />
                ) : null}

                {activeCategory === "network" ? (
                  <NetworkRulesPanel
                    value={value.network}
                    inherited={inherited?.network}
                    readOnly={readOnly}
                    disabled={!value.network.enabled}
                    onChange={(nextNetwork) => onChange({ ...value, network: nextNetwork })}
                    onValidationChange={onValidationChange}
                  />
                ) : null}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
