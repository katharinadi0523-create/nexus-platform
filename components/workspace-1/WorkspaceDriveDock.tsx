"use client";

import { MessageSquarePlus, Minus, MoreHorizontal } from "lucide-react";
import { ClawChatInput } from "./ClawChatInput";
import type { ClawInputAttachment } from "./ClawChatInput";
import type { ClawQuoteItem } from "./ClawSelectionMenu";

export function WorkspaceDriveDock({
  draft,
  onDraftChange,
  onSend,
  quotes,
  onRemoveQuote,
  attachments,
  onRemoveAttachment,
  onRemoveAttachmentSnippet,
  onAddFiles,
  onToast,
  libraryMode = false,
  collapsed = false,
  onCollapsedChange,
}: {
  draft: string;
  onDraftChange: (value: string) => void;
  onSend: () => void;
  quotes: ClawQuoteItem[];
  onRemoveQuote: (id: string) => void;
  attachments: ClawInputAttachment[];
  onRemoveAttachment: (id: string) => void;
  onRemoveAttachmentSnippet: (attachmentId: string, snippetId: string) => void;
  onAddFiles: (files: FileList | File[]) => void;
  onToast?: (message: string) => void;
  libraryMode?: boolean;
  collapsed?: boolean;
  onCollapsedChange?: (collapsed: boolean) => void;
}) {
  const lastQuote = quotes[quotes.length - 1]?.text?.trim() ?? "";
  const snippetCount = attachments.reduce((count, item) => count + (item.snippets?.length ?? 0), 0);
  const citedCount = quotes.length + snippetCount;
  const lastSnippetFile = [...attachments]
    .reverse()
    .find((item) => (item.snippets?.length ?? 0) > 0);
  const lastAttachment = attachments[attachments.length - 1]?.fileName?.trim() ?? "";
  const quotePlaceholder =
    citedCount > 1
      ? `已引用 ${citedCount} 处，可继续刮选添加，输入问题后发送`
      : lastSnippetFile
        ? `围绕「${lastSnippetFile.fileName}」中的引用提问`
        : lastQuote
          ? `围绕引用内容提问：${lastQuote.length > 72 ? `${lastQuote.slice(0, 72)}…` : lastQuote}`
          : lastAttachment
            ? `已引用「${lastAttachment}」，输入问题后发送`
            : libraryMode
              ? "请输入你的需求~"
              : "引用文件或直接提问，Enter 发送";

  if (libraryMode) {
    if (collapsed) {
      return (
        <div className="pointer-events-none sticky bottom-4 z-20 flex justify-center px-4 pb-3">
          <button
            type="button"
            onClick={() => onCollapsedChange?.(false)}
            className="pointer-events-auto inline-flex h-10 items-center gap-2 rounded-full border border-[#dfe2eb] bg-white px-4 text-[13px] font-medium text-[#0f131f] shadow-[0_6px_20px_rgba(15,19,31,0.10)] transition hover:border-[#184ff2] hover:text-[#184ff2]"
          >
            <MessageSquarePlus className="h-4 w-4 text-[#184ff2]" />
            <span>新聊天</span>
            {citedCount + attachments.length > 0 ? (
              <span className="rounded-full bg-[#edf5ff] px-1.5 py-0.5 text-[11px] font-semibold text-[#184ff2]">
                {citedCount + attachments.length}
              </span>
            ) : null}
          </button>
        </div>
      );
    }

    return (
      <footer className="pointer-events-none shrink-0 bg-gradient-to-t from-white via-white/95 to-transparent px-6 pb-4 pt-2" aria-label="资料库对话">
        <div className="pointer-events-auto mx-auto w-full max-w-[680px] overflow-hidden rounded-[16px] border border-[#dfe2eb] bg-white shadow-[0_8px_28px_rgba(15,19,31,0.08)]">
          <div className="flex h-10 items-center justify-between border-b border-[#f1f3f7] px-3">
            <button
              type="button"
              onClick={() => onCollapsedChange?.(true)}
              className="inline-flex items-center gap-1.5 rounded-[6px] px-2 py-1 text-[12px] font-medium text-[#4a5169] transition hover:bg-[#f5f7fc] hover:text-[#0f131f]"
            >
              <Minus className="h-3.5 w-3.5" />
              <span>最小化新聊天</span>
            </button>
            <button
              type="button"
              onClick={() => onToast?.("引用文档或选中多文件即可直接发起新对话")}
              className="inline-flex h-7 w-7 items-center justify-center rounded-[6px] text-[#646c85] hover:bg-[#f5f7fc] hover:text-[#0f131f]"
              aria-label="更多"
            >
              <MoreHorizontal className="h-4 w-4" />
            </button>
          </div>
          <div className="claw-composer px-2 pb-2 pt-1">
            <ClawChatInput
              value={draft}
              onChange={onDraftChange}
              onSend={onSend}
              placeholder={quotePlaceholder}
              quotes={quotes}
              onRemoveQuote={onRemoveQuote}
              attachments={attachments}
              onRemoveAttachment={onRemoveAttachment}
              onRemoveAttachmentSnippet={onRemoveAttachmentSnippet}
              onAddFiles={onAddFiles}
              onToast={onToast}
            />
          </div>
        </div>
      </footer>
    );
  }

  return (
    <footer className="workspace-drive-dock" aria-label="工作空间对话">
      <div className="claw-composer">
        <ClawChatInput
          value={draft}
          onChange={onDraftChange}
          onSend={onSend}
          placeholder={quotePlaceholder}
          quotes={quotes}
          onRemoveQuote={onRemoveQuote}
          attachments={attachments}
          onRemoveAttachment={onRemoveAttachment}
          onRemoveAttachmentSnippet={onRemoveAttachmentSnippet}
          onAddFiles={onAddFiles}
          onToast={onToast}
        />
      </div>
    </footer>
  );
}
