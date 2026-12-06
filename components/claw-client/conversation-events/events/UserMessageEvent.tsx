"use client";

import { useEffect, useMemo, useState } from "react";
import {
  FileCode2,
  FileImage,
  FileSpreadsheet,
  FileText,
} from "lucide-react";
import {
  usePersonalChatContext,
  type SidebarFileRequest,
} from "@/components/claw-client/personal-chat-context";
import { cn } from "@/lib/utils";

export interface AttachmentVisual {
  badge: string;
  label: string;
  icon: typeof FileText;
  isImage: boolean;
}

export function getAttachmentFileVisual(title: string, format?: string): AttachmentVisual {
  const ext = (format || title.split(".").pop() || "file").toLowerCase();
  if (["png", "jpg", "jpeg", "gif", "webp", "svg", "bmp"].includes(ext)) {
    return { badge: "bg-[#f2ecff] text-[#7c3aed]", label: ext.toUpperCase(), icon: FileImage, isImage: true };
  }
  if (ext.includes("pdf")) {
    return { badge: "bg-[#ffe8e8] text-[#e52e2d]", label: "PDF", icon: FileText, isImage: false };
  }
  if (ext.includes("doc")) {
    return { badge: "bg-[#e8f0ff] text-[#184ff2]", label: "DOCX", icon: FileText, isImage: false };
  }
  if (ext.includes("csv") || ext.includes("xls") || ext.includes("tsv")) {
    return { badge: "bg-[#e7f8f2] text-[#0cbf92]", label: ext.toUpperCase(), icon: FileSpreadsheet, isImage: false };
  }
  if (ext === "md") {
    return { badge: "bg-[#edf2ff] text-[#3b5bdb]", label: "MD", icon: FileCode2, isImage: false };
  }
  if (ext === "html" || ext === "htm") {
    return { badge: "bg-[#fff1e8] text-[#ea580c]", label: "HTML", icon: FileCode2, isImage: false };
  }
  return {
    badge: "bg-[#eef1f6] text-[#646c85]",
    label: ext.length > 5 ? "FILE" : ext.toUpperCase(),
    icon: FileText,
    isImage: false,
  };
}

export function AttachmentFileBadge({
  name,
  format,
  className,
  iconClassName,
}: {
  name: string;
  format?: string;
  className?: string;
  iconClassName?: string;
}) {
  const visual = getAttachmentFileVisual(name, format);
  const Icon = visual.icon;
  return (
    <span
      className={cn(
        "flex h-6 w-6 shrink-0 items-center justify-center rounded-[5px]",
        visual.badge,
        className,
      )}
    >
      <Icon className={cn("h-3.5 w-3.5", iconClassName)} />
    </span>
  );
}

export type UserMessageAttachmentInput =
  | string
  | {
      name: string;
      format?: string;
      size?: string;
      imageSrc?: string;
      content?: string;
      path?: string;
      file?: File;
    };

export interface UserMessageEventProps {
  content: string;
  attachments?: UserMessageAttachmentInput[];
  onPreviewFile?: (file: SidebarFileRequest) => void;
  /** 右侧子智能体详情内使用紧凑气泡字号 */
  compact?: boolean;
  className?: string;
}

function ImageAttachmentThumb({
  name,
  imageSrc,
  file,
  onClick,
}: {
  name: string;
  imageSrc?: string;
  file?: File;
  onClick: () => void;
}) {
  const [objectUrl, setObjectUrl] = useState("");
  useEffect(() => {
    if (imageSrc || !file) return;
    const url = URL.createObjectURL(file);
    const frame = window.requestAnimationFrame(() => setObjectUrl(url));
    return () => {
      window.cancelAnimationFrame(frame);
      URL.revokeObjectURL(url);
    };
  }, [file, imageSrc]);

  const src = imageSrc || objectUrl;
  if (!src) return null;

  return (
    <button
      type="button"
      onClick={onClick}
      title={name}
      className="h-[52px] w-[52px] shrink-0 overflow-hidden rounded-[8px] border border-[#ebeef5] bg-white transition hover:opacity-90"
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt={name} className="h-full w-full object-cover" />
    </button>
  );
}

/**
 * 复用型用户消息组件（对齐 Figma `4213:97608` query & `4895:187073`）：
 * 附件卡片位于消息气泡上方右对齐展示，文本气泡采用无边框淡蓝底 `#184ff2` 8%–10% 透明度。
 */
export function UserMessageEvent({
  content,
  attachments,
  onPreviewFile,
  compact = false,
  className,
}: UserMessageEventProps) {
  const personalChat = usePersonalChatContext();
  const [showAllAttachments, setShowAllAttachments] = useState(false);

  const normalizedAttachments = useMemo(
    () =>
      (attachments ?? []).map((item) =>
        typeof item === "string" ? { name: item } : item,
      ),
    [attachments],
  );

  const openPreview = onPreviewFile ?? personalChat?.openFileInSidebar;
  const maxVisible = 4;
  const visibleAttachments = showAllAttachments
    ? normalizedAttachments
    : normalizedAttachments.slice(0, maxVisible);
  const overflowCount = Math.max(0, normalizedAttachments.length - visibleAttachments.length);

  return (
    <div className={cn("flex flex-col items-end gap-2", className)}>
      {visibleAttachments.length > 0 ? (
        <div className="flex max-w-full flex-wrap items-center justify-end gap-2">
          {visibleAttachments.map((item, idx) => {
            const visual = getAttachmentFileVisual(item.name, item.format);
            const isImagePreviewable = Boolean(
              item.imageSrc || (visual.isImage && item.file),
            );
            const handleOpen = () =>
              openPreview?.({
                id: `user-att:${item.name}:${idx}`,
                name: item.name,
                path: item.path ?? item.name,
                format: item.format ?? visual.label,
                size: item.size,
                content: item.content,
                file: item.file,
              });

            if (isImagePreviewable) {
              return (
                <ImageAttachmentThumb
                  key={`${item.name}-${idx}`}
                  name={item.name}
                  imageSrc={item.imageSrc}
                  file={item.file}
                  onClick={handleOpen}
                />
              );
            }

            return (
              <button
                key={`${item.name}-${idx}`}
                type="button"
                onClick={handleOpen}
                title={item.name}
                className="flex h-[52px] items-center gap-2 rounded-[8px] bg-[#f5f7fc] px-3 py-2 text-left transition hover:bg-[#edf2fc]"
              >
                <AttachmentFileBadge name={item.name} format={item.format} />
                <span className="min-w-0">
                  <span className="block max-w-[160px] truncate text-[12px] leading-[18px] text-[#292f42]">
                    {item.name}
                  </span>
                  <span className="flex items-center gap-2 text-[11px] leading-[16px] text-[#9ca3b8]">
                    <span>{item.format || visual.label}</span>
                    {item.size ? <span>{item.size}</span> : null}
                  </span>
                </span>
              </button>
            );
          })}

          {overflowCount > 0 ? (
            <button
              type="button"
              onClick={() => setShowAllAttachments(true)}
              className="flex h-[52px] items-center justify-center rounded-[8px] bg-[#f5f7fc] px-3 text-[12px] text-[#646c85] transition hover:bg-[#edf2fc]"
              title="查看全部附件"
            >
              +{overflowCount}
            </button>
          ) : null}
        </div>
      ) : null}

      {content ? (
        <div
          className={cn(
            "whitespace-pre-wrap break-words bg-[rgba(24,79,242,0.08)] text-[#292f42]",
            compact
              ? "max-w-[90%] rounded-[10px] px-3.5 py-2.5 text-[13px] leading-5"
              : "max-w-[82%] rounded-[12px] px-4 py-3 text-[14px] leading-[22px]",
          )}
        >
          {content}
        </div>
      ) : null}
    </div>
  );
}
