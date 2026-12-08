"use client";

import { useState, type DragEvent } from "react";
import { CheckCircle2, Copy, LoaderCircle, Trash2, Upload, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

export type SkillCreateModalValidationStatus = "idle" | "validating" | "valid" | "invalid";

interface SkillCreateModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  fileName?: string;
  validationStatus: SkillCreateModalValidationStatus;
  validationError?: string;
  parsedName?: string;
  parsedDescription?: string;
  onPickFile: () => void;
  onDropFile: (file: File) => void;
  onClearFile: () => void;
  onConfirm: () => void;
}

function ZipFileGlyph() {
  return (
    <span className="inline-flex h-5 w-4 shrink-0 items-center justify-center rounded-[3px] bg-[#16c64f] text-[8px] font-bold tracking-tight text-white">
      Z
    </span>
  );
}

export function SkillCreateModal({
  open,
  onOpenChange,
  fileName,
  validationStatus,
  validationError,
  parsedName,
  parsedDescription,
  onPickFile,
  onDropFile,
  onClearFile,
  onConfirm,
}: SkillCreateModalProps) {
  const [dragging, setDragging] = useState(false);

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setDragging(false);
    const file = event.dataTransfer.files?.[0];
    if (file) {
      onDropFile(file);
    }
  };

  const handleUseSampleZip = async () => {
    try {
      const JSZip = (await import("jszip")).default;
      const zip = new JSZip();
      zip.file(
        "SKILL.md",
        `---
name: docx
description: "Use this skill whenever the user wants to create, read, edit, or manipulate Word documents (.docx files). Triggers include any mention of 'Word doc', '.docx', or requests to produce professional documents with formatting like tables of contents, headings, page numbers, or letterheads."
---

# docx

支持生成、解析与格式化 Word (.docx) 文档，自动处理标题层级、目录、页眉页脚与表格排版。
`
      );
      const blob = await zip.generateAsync({ type: "blob" });
      const sampleFile = new File([blob], "employeelist.zip", {
        type: "application/zip",
      });
      onDropFile(sampleFile);
    } catch {
      toast.error("示例压缩包生成失败");
    }
  };

  const handleCopyName = async () => {
    if (!parsedName) return;
    try {
      await navigator.clipboard.writeText(parsedName);
      toast.success("已复制技能名称");
    } catch {
      toast.error("复制失败");
    }
  };

  const hasFile = Boolean(fileName);
  const canConfirm = validationStatus === "valid" && Boolean(parsedName);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        className="w-[calc(100vw-2rem)] sm:max-w-[600px] gap-0 overflow-hidden rounded-[8px] border border-[#ebeef5] bg-white p-0 shadow-[0_12px_36px_rgba(15,19,31,0.16)]"
      >
        <DialogHeader className="flex h-[64px] flex-row items-center justify-between border-b border-[#ebeef5] px-6 py-0">
          <DialogTitle className="text-[16px] font-semibold leading-[24px] text-[#0f131f]">
            创建技能
          </DialogTitle>
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            aria-label="关闭"
            className="inline-flex size-7 items-center justify-center rounded-[4px] text-[#646c85] transition-colors hover:bg-[#f5f7fc] hover:text-[#0f131f]"
          >
            <X className="size-4" />
          </button>
        </DialogHeader>

        <div className="space-y-3 px-6 py-6">
          <div
            role="button"
            tabIndex={0}
            onClick={onPickFile}
            onKeyDown={(event) => {
              if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                onPickFile();
              }
            }}
            onDragOver={(event) => {
              event.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={handleDrop}
            className={cn(
              "flex h-[190px] w-full cursor-pointer flex-col items-center justify-center rounded-[4px] border border-dashed px-6 text-center transition-colors",
              dragging
                ? "border-[#184ff2] bg-[#edf5ff]/60"
                : "border-[#c3c7d4] bg-[#f7f8fa] hover:border-[#184ff2] hover:bg-[#f5f7fc]"
            )}
          >
            <Upload className="mb-3 size-6 text-[#86909c]" />
            <div className="text-[14px] font-medium leading-[22px] text-[#4e5969]">
              点击选择或拖拽zip压缩包到此处
            </div>
            <div className="mt-1.5 space-y-0.5 text-[12px] leading-[18px] text-[#86909c]">
              <p>仅支持上传单份.zip 格式文件，文件大小不超过 100MB</p>
              <p>压缩包根目录需存在 YAML 格式的 SKILL.md，文件内必须填写技能名称与描述</p>
            </div>
          </div>

          {!hasFile ? (
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => void handleUseSampleZip()}
                className="text-[12px] font-medium text-[#184ff2] hover:underline"
              >
                使用示例包快速体验
              </button>
            </div>
          ) : null}

          {hasFile ? (
            <div className="flex items-center gap-2">
              <div className="flex h-[36px] min-w-0 flex-1 items-center justify-between rounded-[4px] bg-[#f5f7fc] px-3">
                <div className="flex min-w-0 items-center gap-2">
                  <ZipFileGlyph />
                  <span className="truncate text-[14px] text-[#292f42]">{fileName}</span>
                </div>
                {validationStatus === "validating" ? (
                  <LoaderCircle className="size-4 shrink-0 animate-spin text-[#184ff2]" />
                ) : validationStatus === "valid" ? (
                  <CheckCircle2 className="size-4 shrink-0 text-[#0cbf92]" />
                ) : null}
              </div>
              <button
                type="button"
                onClick={onClearFile}
                aria-label="移除文件"
                title="移除文件"
                className="inline-flex size-7 shrink-0 items-center justify-center rounded-[4px] text-[#646c85] transition-colors hover:bg-[#f5f7fc] hover:text-[#e52e2d]"
              >
                <Trash2 className="size-4" />
              </button>
            </div>
          ) : null}

          {validationStatus === "invalid" && validationError ? (
            <div className="rounded-[4px] border border-[#f5c2c7] bg-[#fff5f5] px-3 py-2 text-[12px] leading-[18px] text-[#e52e2d]">
              {validationError}
            </div>
          ) : null}

          {validationStatus === "valid" && parsedName ? (
            <div className="max-h-[126px] overflow-y-auto rounded-[4px] border border-[#dfe2eb] bg-[#f7f8fa] px-4 py-3 text-[12px] leading-[20px] text-[#4e5969]">
              <div className="flex items-center gap-1.5">
                <span className="font-medium text-[#292f42]">Name：</span>
                <span className="font-medium text-[#0f131f]">{parsedName}</span>
                <button
                  type="button"
                  onClick={() => void handleCopyName()}
                  aria-label="复制技能名称"
                  title="复制技能名称"
                  className="inline-flex size-4 items-center justify-center rounded text-[#646c85] transition-colors hover:text-[#184ff2]"
                >
                  <Copy className="size-3" />
                </button>
              </div>
              <div className="mt-1.5 break-words">
                <span className="font-medium text-[#292f42]">Description：</span>
                <span>{parsedDescription}</span>
              </div>
            </div>
          ) : null}
        </div>

        <DialogFooter className="flex h-[72px] flex-row items-center justify-end gap-2 border-t border-[#ebeef5] px-6 py-0">
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            className="h-8 rounded-[4px] border-[#c3c7d4] bg-white px-4 text-[14px] font-normal text-[#292f42] shadow-none hover:bg-[#f5f7fc]"
          >
            取消
          </Button>
          <Button
            type="button"
            disabled={!canConfirm}
            onClick={onConfirm}
            className="h-8 rounded-[4px] bg-[#184ff2] px-4 text-[14px] font-normal text-white shadow-none hover:bg-[#1340cc] disabled:bg-[#94b0ff] disabled:opacity-100"
          >
            确定
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
