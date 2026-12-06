"use client";

import { useState } from "react";
import { FileCode2, FileImage, FileSpreadsheet, FileText } from "lucide-react";
import { cn } from "@/lib/utils";

export interface ArtifactFileItem {
  title: string;
  meta?: string;
  format?: string;
  size?: string;
  content?: string;
}

export interface ArtifactDeliveryEventProps {
  files: ArtifactFileItem[];
  onPreviewFile?: (file: ArtifactFileItem) => void;
}

function getFileVisual(title: string, format?: string) {
  const ext = (format || title.split(".").pop() || "file").toLowerCase();
  if (ext.includes("pdf")) {
    return { badge: "bg-[#ffe8e8] text-[#e52e2d]", label: "PDF", icon: FileText };
  }
  if (ext.includes("doc")) {
    return { badge: "bg-[#e8f0ff] text-[#184ff2]", label: "DOCX", icon: FileText };
  }
  if (ext.includes("csv") || ext.includes("xls")) {
    return { badge: "bg-[#e7f8f2] text-[#0cbf92]", label: ext.toUpperCase(), icon: FileSpreadsheet };
  }
  if (ext.includes("png") || ext.includes("jpg") || ext.includes("svg")) {
    return { badge: "bg-[#f2ecff] text-[#7c3aed]", label: ext.toUpperCase(), icon: FileImage };
  }
  if (ext.includes("md")) {
    return { badge: "bg-[#edf2ff] text-[#3b5bdb]", label: "MD", icon: FileCode2 };
  }
  return { badge: "bg-[#f4f6fa] text-[#646c85]", label: ext.toUpperCase(), icon: FileText };
}

/**
 * Figma `2301:46464`: 产物文件横排条（超过 3 个时显示 `+N 展开`）。
 */
export function ArtifactDeliveryEvent({ files, onPreviewFile }: ArtifactDeliveryEventProps) {
  const [expanded, setExpanded] = useState(false);
  if (!files.length) return null;

  const maxCollapsed = 3;
  const visible = expanded ? files : files.slice(0, maxCollapsed);
  const hiddenCount = Math.max(0, files.length - visible.length);

  return (
    <div className="space-y-2 pt-1">
      <div className="text-[12px] text-[#646c85]">产物文件 {files.length}</div>
      <div className="flex flex-wrap items-center gap-2">
        {visible.map((file) => {
          const visual = getFileVisual(file.title, file.format);
          const Icon = visual.icon;
          const subtitle =
            file.meta ||
            [visual.label, file.size].filter(Boolean).join(" · ") ||
            visual.label;
          return (
            <button
              key={file.title}
              type="button"
              onClick={() => onPreviewFile?.(file)}
              className="flex max-w-[240px] items-center gap-2.5 rounded-[10px] border border-[#ebeef5] bg-[#f8f9fc] px-3 py-2 text-left transition hover:border-[#c9d7f8] hover:bg-[#f4f7ff]"
            >
              <span
                className={cn(
                  "flex h-8 w-8 shrink-0 items-center justify-center rounded-[6px]",
                  visual.badge,
                )}
              >
                <Icon className="h-4 w-4" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[12px] font-medium text-[#0f131f]">
                  {file.title}
                </span>
                <span className="block truncate text-[11px] text-[#9ca3b8]">{subtitle}</span>
              </span>
            </button>
          );
        })}

        {hiddenCount > 0 ? (
          <button
            type="button"
            onClick={() => setExpanded(true)}
            className="inline-flex h-[50px] items-center rounded-[10px] border border-[#ebeef5] bg-[#f8f9fc] px-3.5 text-[12px] font-medium text-[#4a5169] transition hover:border-[#c9d7f8] hover:text-[#184ff2]"
          >
            +{hiddenCount} 展开
          </button>
        ) : expanded && files.length > maxCollapsed ? (
          <button
            type="button"
            onClick={() => setExpanded(false)}
            className="inline-flex h-[50px] items-center rounded-[10px] border border-[#ebeef5] bg-white px-3 text-[12px] text-[#646c85] hover:text-[#0f131f]"
          >
            收起
          </button>
        ) : null}
      </div>
    </div>
  );
}
