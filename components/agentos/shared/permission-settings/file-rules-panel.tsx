"use client";

import { Tag } from "@arco-design/web-react";
import { IconLock } from "@arco-design/web-react/icon";
import {
  FILE_SYSTEM_PATHS_COUNT,
  type FilePolicy,
} from "@/lib/agentos/permission-rules";
import { FileFolderSection } from "./file-folder-section";
import { FileTypeSection } from "./file-type-section";

export interface FileRulesPanelProps {
  value: FilePolicy;
  inherited?: FilePolicy;
  readOnly?: boolean;
  disabled?: boolean;
  onChange: (next: FilePolicy) => void;
}

export function FileRulesPanel({
  value,
  inherited,
  readOnly = false,
  disabled = false,
  onChange,
}: FileRulesPanelProps) {
  return (
    <div className="flex min-w-0 flex-col gap-5">
      <div className="flex items-center justify-between gap-4 rounded-[4px] border border-[color:var(--yb-border-2)] bg-[color:var(--color-fill-1)] px-4 py-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <IconLock className="shrink-0 text-[color:var(--color-text-3)]" style={{ fontSize: 16 }} />
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-[14px] leading-[22px] font-semibold text-[color:var(--color-text-1)]">
                系统路径
              </span>
              <Tag size="small" color="gray">
                {FILE_SYSTEM_PATHS_COUNT} 条，不可修改
              </Tag>
            </div>
            <p className="mt-0.5 text-[12px] leading-[18px] text-[color:var(--color-text-3)]">
              涵盖系统核心目录与敏感运行路径，始终拒绝读写与删除；系统内置的规则不能修改。
            </p>
          </div>
        </div>
      </div>

      <FileFolderSection
        folders={value.folders}
        inheritedFolders={inherited?.enabled ? inherited.folders : undefined}
        readOnly={readOnly}
        disabled={disabled}
        onChange={(nextFolders) => onChange({ ...value, folders: nextFolders })}
      />

      <FileTypeSection
        fileTypes={value.fileTypes}
        inheritedFileTypes={inherited?.enabled ? inherited.fileTypes : undefined}
        readOnly={readOnly}
        disabled={disabled}
        onChange={(nextTypes) => onChange({ ...value, fileTypes: nextTypes })}
      />
    </div>
  );
}
