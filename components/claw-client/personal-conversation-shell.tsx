"use client";

import { useCallback, useMemo, useRef, useState, type ReactNode } from "react";
import type { BrowserActivityEvent, BrowserOpenRequest } from "./live-browser-surface";
import { PanelRightOpen } from "lucide-react";
import {
  PersonalChatContext,
  type PersonalChatAttachment,
  type SidebarFileRequest,
} from "./personal-chat-context";
import {
  PersonalConversationSidePanel,
  type ConversationPanelFile,
  type ConversationPanelTask,
  type PersonalPanelView,
} from "./personal-conversation-side-panel";

function PersonalChatHeader({
  title,
  open,
  onOpenPanel,
  minimal = false,
  actions,
}: {
  title: string;
  open: boolean;
  onOpenPanel: () => void;
  minimal?: boolean;
  actions?: ReactNode;
}) {
  if (minimal) {
    if (open && !actions) return null;
    return (
      <div className="flex h-11 shrink-0 items-center justify-end gap-2 px-4">
        {actions}
        {!open ? (
          <button
            type="button"
            onClick={onOpenPanel}
            aria-label="打开会话侧栏"
            title="打开会话侧栏"
            className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] text-[#646c85] transition hover:bg-[rgba(15,19,31,0.04)] hover:text-[#0f131f] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#184ff2]"
          >
            <PanelRightOpen className="h-4 w-4" />
          </button>
        ) : null}
      </div>
    );
  }
  return (
    <header className="flex h-14 shrink-0 items-center gap-3 border-b border-[#ebeef5] bg-white px-5">
      <h1 className="min-w-0 flex-1 truncate text-[14px] font-medium text-[#0f131f]">{title}</h1>
      {actions}
      {!open ? (
        <button
          type="button"
          onClick={onOpenPanel}
          aria-label="打开会话侧栏"
          title="打开会话侧栏"
          className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] text-[#646c85] transition hover:bg-[rgba(15,19,31,0.04)] hover:text-[#0f131f] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#184ff2]"
        >
          <PanelRightOpen className="h-4 w-4" />
        </button>
      ) : null}
    </header>
  );
}

export interface PersonalConversationShellProps {
  title: string;
  children: ReactNode;
  defaultOpen?: boolean;
  initialView?: PersonalPanelView;
  minimalHeader?: boolean;
  headerActions?: ReactNode;
  seedDraft?: string;
  outputs?: ConversationPanelFile[];
  tasks?: ConversationPanelTask[];
  agents?: ConversationPanelTask[];
  leadAgentName?: string;
  leadAgentStatus?: string;
  historicalMaterials?: PersonalChatAttachment[];
  browserPanel?: {
    open: boolean;
    view: PersonalPanelView;
    width: number;
    openRequest?: BrowserOpenRequest;
    onOpenChange: (open: boolean) => void;
    onViewChange: (view: PersonalPanelView) => void;
    onWidthChange: (width: number) => void;
    onActivity?: (event: BrowserActivityEvent) => void;
    readAfterOpen?: boolean;
  };
}

/**
 * 统一的基础使用端会话容器：
 * - 始终保持主对话区在左、会话侧栏在右的左右分栏结构（不受视口宽度影响）
 * - 自动注入文件侧栏预览、子智能体侧栏查看、资料库打开等上下文能力
 */
export function PersonalConversationShell({
  title,
  children,
  defaultOpen = true,
  initialView = "workspace",
  minimalHeader = false,
  headerActions,
  seedDraft = "",
  outputs = [],
  tasks = [],
  agents,
  leadAgentName,
  leadAgentStatus,
  historicalMaterials = [],
  browserPanel,
}: PersonalConversationShellProps) {
  const [internalOpen, setInternalOpen] = useState(defaultOpen);
  const [internalView, setInternalView] = useState<PersonalPanelView>(initialView);
  const [internalWidth, setInternalWidth] = useState(460);
  const panelOpen = browserPanel?.open ?? internalOpen;
  const panelView = browserPanel?.view ?? internalView;
  const panelWidth = browserPanel?.width ?? internalWidth;
  const setPanelOpen = browserPanel?.onOpenChange ?? setInternalOpen;
  const setPanelView = browserPanel?.onViewChange ?? setInternalView;
  const setPanelWidth = browserPanel?.onWidthChange ?? setInternalWidth;
  const [attachments, setAttachments] = useState<PersonalChatAttachment[]>([]);
  const [incomingDraft, setIncomingDraft] = useState(seedDraft);
  const [agentDetailRequest, setAgentDetailRequest] = useState<{ taskId: string; requestId: number } | null>(null);
  const [filePreviewRequest, setFilePreviewRequest] = useState<{ file: SidebarFileRequest; requestId: number } | null>(null);
  const requestCounter = useRef(0);

  const addAttachments = useCallback((items: PersonalChatAttachment[]) => {
    setAttachments((current) => {
      const ids = new Set(current.map((item) => item.id));
      return [...current, ...items.filter((item) => !ids.has(item.id))];
    });
  }, []);

  const removeAttachment = useCallback((id: string) => {
    setAttachments((current) => current.filter((item) => item.id !== id));
  }, []);

  const clearAttachments = useCallback(() => setAttachments([]), []);

  const consumeIncomingDraft = useCallback(() => {
    const text = incomingDraft;
    if (text) setIncomingDraft("");
    return text;
  }, [incomingDraft]);

  const openFileInSidebar = useCallback((file: SidebarFileRequest) => {
    requestCounter.current += 1;
    setFilePreviewRequest({ file, requestId: requestCounter.current });
    setPanelView("file");
    setPanelOpen(true);
  }, []);

  const openSubAgentInSidebar = useCallback((agentIdOrName: string) => {
    requestCounter.current += 1;
    setAgentDetailRequest({ taskId: agentIdOrName, requestId: requestCounter.current });
    setPanelView("collaboration");
    setPanelOpen(true);
  }, []);

  const openWorkspaceInSidebar = useCallback(() => {
    setPanelView("workspace");
    setPanelOpen(true);
  }, []);

  const openArtifactsInSidebar = useCallback(() => {
    setPanelView("files");
    setPanelOpen(true);
  }, []);

  const contextValue = useMemo(
    () => ({
      attachments,
      addAttachments,
      removeAttachment,
      clearAttachments,
      incomingDraft,
      consumeIncomingDraft,
      openFileInSidebar,
      openSubAgentInSidebar,
      openWorkspaceInSidebar,
      openArtifactsInSidebar,
    }),
    [
      attachments,
      addAttachments,
      removeAttachment,
      clearAttachments,
      incomingDraft,
      consumeIncomingDraft,
      openFileInSidebar,
      openSubAgentInSidebar,
      openWorkspaceInSidebar,
      openArtifactsInSidebar,
    ],
  );

  return (
    <PersonalChatContext.Provider value={contextValue}>
      <div className="flex h-full min-h-0 w-full flex-row overflow-hidden bg-white">
        <div className="flex min-w-[280px] flex-1 flex-col overflow-hidden">
          <PersonalChatHeader
            title={title}
            open={panelOpen}
            onOpenPanel={openWorkspaceInSidebar}
            minimal={minimalHeader}
            actions={headerActions}
          />
          <div className="flex min-h-0 flex-1 flex-col overflow-hidden">{children}</div>
        </div>
        <PersonalConversationSidePanel
          open={panelOpen}
          personalMode
          view={panelView}
          panelWidth={panelWidth}
          onPanelWidthChange={setPanelWidth}
          onViewChange={(nextView) => {
            setPanelView(nextView);
            setPanelOpen(true);
          }}
          onClose={() => setPanelOpen(false)}
          outputs={outputs}
          tasks={tasks}
          agents={agents}
          agentDetailRequest={agentDetailRequest}
          filePreviewRequest={filePreviewRequest}
          leadAgentName={leadAgentName}
          leadAgentStatus={leadAgentStatus}
          conversationTitle={title}
          historicalMaterials={historicalMaterials}
          browserOpenRequest={browserPanel?.openRequest}
          onBrowserActivity={browserPanel?.onActivity}
          recordBrowserPageRead={browserPanel?.readAfterOpen}
        />
      </div>
    </PersonalChatContext.Provider>
  );
}
