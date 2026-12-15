"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  Bot,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Circle,
  Copy,
  Download,
  FileText,
  Globe2,
  LoaderCircle,
  LocateFixed,
  Maximize2,
  MessageSquare,
  Minimize2,
  MoreHorizontal,
  PanelRightClose,
  Paperclip,
  Pencil,
  Search,
  Trash2,
  Users,
  X,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type {
  WorkspaceEntryItem,
  WorkspaceFolderItem,
} from "@/lib/mock/claw-hub-next";
import { CLAW_CLIENT_WORKSPACE_ROOT } from "./personal-workspace-data";
import {
  usePersonalChatContext,
  type PersonalChatAttachment,
  type SidebarFileRequest,
} from "./personal-chat-context";
import {
  AttachmentFileBadge,
  UserMessageEvent,
} from "@/components/claw-client/conversation-events";
import { LiveBrowserSurface, type BrowserActivityEvent, type BrowserOpenRequest } from "./live-browser-surface";
import { ExecutionTurn } from "@/components/claw-client/execution-process/execution-turn";
import type { RawItem, TurnState } from "@/components/claw-client/execution-process/model";
import {
  DocumentFilePreview,
  getExt,
  inferPreviewKind,
  type PdfPage,
  type SpreadsheetSheet,
} from "@/components/workspace-1/DocumentFilePreview";
import { WorkspaceHtmlFilePreview } from "@/components/workspace-1/WorkspaceHtmlFilePreview";
import { SkillFilePreview } from "@/components/skillhub-v2/skill-file-preview";
import { cn } from "@/lib/utils";
import { useOptionalWorkspaceCatalog } from "@/components/workspace-1/workspaceCatalog";
import { FileGlyph } from "@/components/skillhub-v2/shared";
import { entryName } from "@/components/skillhub-v2/skill-file-ops";
import { SkillFilesTab, type SkillFilesTabHandle } from "@/components/skillhub-v2/skill-files-tab";
import { skillFileBaseName } from "@/components/workspace-1/workspaceFileQuote";

export type PersonalPanelView = "summary" | "execution" | "collaboration" | "browser" | "files" | "workspace" | "file";

export type ConversationPanelFile = {
  id: string;
  name: string;
  path: string;
  size: string;
  source?: string;
  status?: "new" | "modified";
  updatedAt?: string | number;
  content?: string;
  format?: string;
  file?: File;
};

export type SubagentTraceEvent = {
  id: string;
  kind: "thought" | "skill" | "plugin" | "tool";
  title: string;
  content?: string;
  duration?: string;
  status: "done" | "running" | "failed";
  expandedByDefault?: boolean;
};

export type SubagentRound = {
  id: string;
  label?: string;
  prompt: string;
  items?: RawItem[];
  elapsed?: number;
  state?: TurnState;
  traceEvents?: SubagentTraceEvent[];
};

export type ConversationPanelTask = {
  id: string;
  title: string;
  agentName?: string;
  agentRole?: string;
  status: "done" | "running" | "pending" | "failed";
  kind?: "task" | "subagent";
  recordContent?: string;
  prompt?: string;
  traceEvents?: SubagentTraceEvent[];
  /** 同一个子会话被多次调用时，按调用顺序展示每次的任务与过程。 */
  rounds?: SubagentRound[];
  durationLabel?: string;
  updatedAt?: string | number;
};

type SummarySectionKey = "tasks" | "taskList" | "subagents" | "outputs" | "materials";

const SUMMARY_ROW_HEIGHTS: Record<SummarySectionKey, number> = {
  tasks: 40,
  taskList: 40,
  subagents: 48,
  outputs: 60,
  materials: 48,
};

const SUMMARY_SECTION_WEIGHTS: Record<SummarySectionKey, number> = {
  tasks: 0.25,
  taskList: 0.55,
  subagents: 0.45,
  outputs: 0.4,
  materials: 0.35,
};
const PROCESS_STATUS_HEIGHT = 62;
const PROCESS_TABS_HEIGHT = 38;
const SUMMARY_TIME_ZONE = "Asia/Shanghai";

const TEXT_EDITABLE_EXTS = new Set([
  "md",
  "html",
  "htm",
  "csv",
  "tsv",
  "json",
  "yaml",
  "yml",
  "toml",
  "xml",
  "txt",
  "py",
  "js",
  "ts",
  "tsx",
  "jsx",
  "css",
  "sql",
  "sh",
  "env",
]);

function SubAgentRailIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" fill="none" className={className} aria-hidden="true">
      <path
        d="M8.75 2.1a1.5 1.5 0 0 0-1.5 0L3.3 4.38A1.5 1.5 0 0 0 2.55 5.68v4.64a1.5 1.5 0 0 0 .75 1.3l3.95 2.28a1.5 1.5 0 0 0 1.5 0l3.95-2.28a1.5 1.5 0 0 0 .75-1.3V7.9"
        stroke="currentColor"
        strokeWidth="1.25"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M6.25 7.4v1.6M9.75 7.4v1.6" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
      <path
        d="M12.5 1.5l.45 1.35 1.35.45-1.35.45-.45 1.35-.45-1.35-1.35-.45 1.35-.45.45-1.35z"
        fill="currentColor"
      />
    </svg>
  );
}

function LibraryRailIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" fill="none" className={className} aria-hidden="true">
      <rect x="2" y="2.2" width="3" height="11.6" rx="0.8" stroke="currentColor" strokeWidth="1.25" />
      <rect x="5" y="2.2" width="3" height="11.6" rx="0.8" stroke="currentColor" strokeWidth="1.25" />
      <rect
        x="9.6"
        y="2.3"
        width="3"
        height="11.6"
        rx="0.8"
        transform="rotate(-12 9.6 2.3)"
        stroke="currentColor"
        strokeWidth="1.25"
      />
    </svg>
  );
}

function formatArtifactTimestamp(value?: string | number) {
  if (value == null) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;

  const time = new Intl.DateTimeFormat("zh-CN", {
    timeZone: SUMMARY_TIME_ZONE,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(date);
  const dateParts = new Intl.DateTimeFormat("en-CA", {
    timeZone: SUMMARY_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const datePart = (type: Intl.DateTimeFormatPartTypes) => dateParts.find((part) => part.type === type)?.value ?? "";
  const todayParts = new Intl.DateTimeFormat("en-CA", {
    timeZone: SUMMARY_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const todayPart = (type: Intl.DateTimeFormatPartTypes) => todayParts.find((part) => part.type === type)?.value ?? "";
  const isToday = datePart("year") === todayPart("year") && datePart("month") === todayPart("month") && datePart("day") === todayPart("day");
  const label = isToday ? time : `${datePart("month")}-${datePart("day")} ${time}`;
  const fullLabel = new Intl.DateTimeFormat("zh-CN", {
    timeZone: SUMMARY_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  }).format(date);

  return { label, fullLabel, dateTime: date.toISOString() };
}

function allocateSummaryRows(
  availableHeight: number,
  sections: Array<{ key: SummarySectionKey; count: number }>,
  collapsed: Record<SummarySectionKey, boolean>,
) {
  const visibleSections = sections.filter((section) => !collapsed[section.key] && section.count > 0);
  const rows = Object.fromEntries(sections.map((section) => [section.key, 0])) as Record<SummarySectionKey, number>;
  const minHeight = visibleSections.reduce((height, section) => height + SUMMARY_ROW_HEIGHTS[section.key], 0);

  if (visibleSections.length > 0 && availableHeight < minHeight) {
    return { rows, fallbackToPanelScroll: true };
  }

  const totalWeight = visibleSections.reduce((weight, section) => weight + SUMMARY_SECTION_WEIGHTS[section.key], 0) || 1;
  let remainingHeight = Math.max(0, availableHeight);
  while (true) {
    const candidates = visibleSections
      .filter((section) => rows[section.key] < section.count)
      .filter((section) => SUMMARY_ROW_HEIGHTS[section.key] <= remainingHeight)
      .sort((a, b) => {
        const aShare = (rows[a.key] * SUMMARY_ROW_HEIGHTS[a.key]) / (SUMMARY_SECTION_WEIGHTS[a.key] / totalWeight);
        const bShare = (rows[b.key] * SUMMARY_ROW_HEIGHTS[b.key]) / (SUMMARY_SECTION_WEIGHTS[b.key] / totalWeight);
        return aShare - bShare;
      });
    const next = candidates[0];
    if (!next) break;
    rows[next.key] += 1;
    remainingHeight -= SUMMARY_ROW_HEIGHTS[next.key];
  }

  return { rows, fallbackToPanelScroll: false };
}

function SummarySectionHeader({
  title,
  count,
  expanded,
  onToggle,
}: {
  title: string;
  count: number;
  expanded: boolean;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      aria-expanded={expanded}
      onClick={onToggle}
      className="flex h-8 w-full shrink-0 items-center gap-2 rounded-md px-1 text-left hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400"
    >
      {expanded ? <ChevronDown className="h-3.5 w-3.5 text-slate-400" /> : <ChevronRight className="h-3.5 w-3.5 text-slate-400" />}
      <span className="flex-1 text-sm font-semibold text-slate-800">{title}</span>
      <span className="text-xs text-slate-400">{count}</span>
    </button>
  );
}

type WorkspaceFile = {
  id: string;
  name: string;
  path: string;
  sizeLabel: string;
  file?: File;
  content?: string;
  format?: string;
  subagentTask?: ConversationPanelTask;
};

type PersonalConversationSidePanelProps = {
  open: boolean;
  personalMode?: boolean;
  view: PersonalPanelView;
  panelWidth: number;
  onPanelWidthChange: (width: number) => void;
  onViewChange: (view: PersonalPanelView) => void;
  onClose: () => void;
  outputs?: ConversationPanelFile[];
  tasks?: ConversationPanelTask[];
  agents?: ConversationPanelTask[];
  agentDetailRequest?: { taskId: string; requestId: number } | null;
  filePreviewRequest?: { file: SidebarFileRequest; requestId: number } | null;
  leadAgentName?: string;
  leadAgentStatus?: string;
  conversationTitle?: string;
  historicalMaterials?: PersonalChatAttachment[];
  browserOpenRequest?: BrowserOpenRequest;
  onBrowserActivity?: (event: BrowserActivityEvent) => void;
  recordBrowserPageRead?: boolean;
};

function flattenLegacyFiles(folder: WorkspaceFolderItem, parentPath = ""): WorkspaceFile[] {
  return folder.children.flatMap((entry: WorkspaceEntryItem) => {
    const path = parentPath ? `${parentPath} / ${entry.name}` : entry.name;
    if (entry.kind === "folder") return flattenLegacyFiles(entry, path);
    return [{ id: entry.id, name: entry.name, path, sizeLabel: entry.sizeLabel }];
  });
}

function parseDelimitedRows(text: string, delimiter: "," | "\t"): string[][] {
  const rows: string[][] = [];
  for (const line of text.split(/\r?\n/)) {
    if (!line.trim()) continue;
    const cells: string[] = [];
    let current = "";
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        if (inQuotes && line[i + 1] === '"') {
          current += '"';
          i += 1;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (ch === delimiter && !inQuotes) {
        cells.push(current.trim());
        current = "";
      } else {
        current += ch;
      }
    }
    cells.push(current.trim());
    rows.push(cells);
  }
  return rows;
}

function buildPdfPages(fileName: string, content: string): PdfPage[] {
  const trimmed = content.trim();
  if (!trimmed) {
    return [
      {
        title: fileName.replace(/\.[^.]+$/, ""),
        lines: ["文档已完成生成，暂未附带详细分页文本，可通过顶部「下载」查看原始文件。"],
      },
    ];
  }
  const explicitChunks = trimmed.split(/\n\s*---\s*\n/).map((c) => c.trim()).filter(Boolean);
  if (explicitChunks.length > 1) {
    return explicitChunks.map((chunk, idx) => {
      const lines = chunk.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
      const firstLine = lines[0] ?? `第 ${idx + 1} 页`;
      const isHeading = firstLine.startsWith("#");
      return {
        title: isHeading ? firstLine.replace(/^#+\s*/, "") : `${fileName.replace(/\.[^.]+$/, "")} · 第 ${idx + 1} 页`,
        lines: (isHeading ? lines.slice(1) : lines).map((l) => l.replace(/^[-*]\s+/, "• ")),
      };
    });
  }
  const headingSections = trimmed.split(/\n(?=##?\s+)/).map((c) => c.trim()).filter(Boolean);
  if (headingSections.length > 1) {
    return headingSections.map((section) => {
      const lines = section.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
      const heading = lines[0]?.replace(/^#+\s*/, "") ?? fileName;
      return {
        title: heading,
        lines: lines.slice(1).map((l) => l.replace(/^[-*]\s+/, "• ")),
      };
    });
  }
  const allLines = trimmed.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const pages: PdfPage[] = [];
  for (let i = 0; i < allLines.length; i += 10) {
    pages.push({
      title: pages.length === 0 ? fileName.replace(/\.[^.]+$/, "") : `${fileName.replace(/\.[^.]+$/, "")}（续 ${pages.length + 1}）`,
      lines: allLines.slice(i, i + 10),
    });
  }
  return pages;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function buildDocxHtml(fileName: string, content: string): string {
  if (!content.trim()) {
    return `<h1>${escapeHtml(fileName.replace(/\.[^.]+$/, ""))}</h1><p>文档内容预览已就绪。</p>`;
  }
  return content
    .split(/\r?\n\r?\n/)
    .map((block) => {
      const line = block.trim();
      if (line.startsWith("# ")) return `<h1>${escapeHtml(line.slice(2))}</h1>`;
      if (line.startsWith("## ")) return `<h2>${escapeHtml(line.slice(3))}</h2>`;
      return `<p>${escapeHtml(line).replace(/\n/g, "<br/>")}</p>`;
    })
    .join("");
}

function parseDurationSeconds(duration?: string): number {
  if (!duration) return 5;
  const num = Number.parseFloat(duration);
  return Number.isFinite(num) ? Math.max(1, Math.round(num)) : 5;
}

function subagentTraceToRawItems(traceEvents: SubagentTraceEvent[]): RawItem[] {
  return traceEvents.map((event) => {
    if (event.kind === "thought") {
      return {
        kind: "thinking",
        id: event.id,
        seconds: parseDurationSeconds(event.duration),
        text: event.content || event.title,
      };
    }
    if (event.kind === "skill") {
      return {
        kind: "event",
        id: event.id,
        tool: "LoadSkillContent",
        category: "skill",
        name: event.title,
        runningName: `正在使用技能「${event.title}」`,
        ok: event.status !== "failed",
        detail: event.content ? { type: "raw", output: event.content } : undefined,
      };
    }
    if (event.kind === "plugin") {
      return {
        kind: "event",
        id: event.id,
        tool: "CallMcpTool",
        category: "mcp",
        name: event.title,
        runningName: `正在调用「${event.title}」`,
        ok: event.status !== "failed",
        detail: event.content ? { type: "raw", output: event.content } : undefined,
      };
    }
    const lowerTitle = event.title;
    const category =
      lowerTitle.includes("对象检索") || lowerTitle.includes("链接查询") || lowerTitle.includes("本体")
        ? "ontology_query"
        : lowerTitle.includes("执行行为")
          ? "ontology_action"
          : lowerTitle.includes("读取")
            ? "read"
            : "run";
    const tool =
      category === "ontology_query"
        ? "OntologyObjectQuery"
        : category === "ontology_action"
          ? "OntologyActionExecute"
          : category === "read"
            ? "read_file"
            : "execute";
    return {
      kind: "event",
      id: event.id,
      tool,
      category,
      name: event.title,
      runningName: `正在执行「${event.title}」`,
      ok: event.status !== "failed",
      detail: event.content ? { type: "raw", output: event.content } : undefined,
    };
  });
}

function SubagentRecordPreview({
  task,
  onOpenFile,
}: {
  task: ConversationPanelTask;
  onOpenFile?: (file: SidebarFileRequest) => void;
}) {
  const statusLabel = { done: "已完成", running: "执行中...", pending: "等待执行", failed: "执行失败" }[task.status];
  const displayName = task.agentName ?? task.title.replace(/^子智能体：/, "");

  const rounds: SubagentRound[] = useMemo(() => {
    if (task.rounds?.length) return task.rounds;
    const fallbackEvents: SubagentTraceEvent[] = task.traceEvents?.length
      ? task.traceEvents
      : task.status === "pending"
        ? []
        : [
            {
              id: `${task.id}-summary`,
              kind: "thought",
              title: "执行摘要",
              content: task.recordContent ?? "暂无详细执行记录",
              status: task.status === "failed" ? "failed" : task.status === "running" ? "running" : "done",
              expandedByDefault: true,
            },
          ];
    return [
      {
        id: `${task.id}-single`,
        prompt: task.prompt ?? "执行分配的子智能体任务。",
        traceEvents: fallbackEvents,
      },
    ];
  }, [task]);

  return (
    <div className="h-full min-h-0 overflow-y-auto bg-white px-5 py-4">
      <div className="mb-4 flex items-center gap-2.5 border-b border-[#ebeef5] pb-3">
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[7px] bg-[#edf5ff] text-[#184ff2]">
          <SubAgentRailIcon className="h-4 w-4" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span className="truncate text-[14px] font-semibold text-[#0f131f]">{displayName}</span>
            {task.agentRole ? (
              <span className="truncate rounded-[4px] bg-[#f5f7fc] px-1.5 py-0.5 text-[11px] text-[#646c85]">
                {task.agentRole}
              </span>
            ) : null}
          </div>
        </div>
        <span
          className={cn(
            "shrink-0 rounded-full px-2 py-0.5 text-[11px] font-medium",
            task.status === "running"
              ? "bg-[#edf5ff] text-[#184ff2]"
              : task.status === "failed"
                ? "bg-[#ffe8e8] text-[#e52e2d]"
                : "bg-[#f4f6fa] text-[#646c85]",
          )}
        >
          {statusLabel}
          {task.durationLabel ? ` · ${task.durationLabel}` : ""}
        </span>
      </div>

      <div className="space-y-6">
        {rounds.map((round, roundIndex) => {
          const items = round.items ?? subagentTraceToRawItems(round.traceEvents ?? []);
          const roundState: TurnState =
            round.state ??
            (task.status === "running" && roundIndex === rounds.length - 1
              ? "running"
              : task.status === "failed"
                ? "interrupted"
                : "done");
          const lastRunnable =
            roundState === "running"
              ? [...items].reverse().find((item) => item.kind === "event" || item.kind === "thinking")?.id ?? null
              : null;
          const elapsed =
            round.elapsed ??
            items.reduce(
              (sum, item) => sum + (item.kind === "thinking" ? item.seconds : item.kind === "event" ? 2 : 0),
              0,
            );

          return (
            <div key={round.id} className="space-y-4">
              {round.label ? (
                <div className="flex items-center gap-2 text-[11px] text-[#9ca3b8]">
                  <span className="h-px flex-1 bg-[#ebeef5]" />
                  <span>{round.label}</span>
                  <span className="h-px flex-1 bg-[#ebeef5]" />
                </div>
              ) : null}

              <UserMessageEvent content={round.prompt} compact />

              {items.length > 0 ? (
                <ExecutionTurn
                  items={items}
                  runningId={lastRunnable}
                  state={roundState}
                  elapsed={Math.max(1, elapsed)}
                  defaultExpanded
                  onOpenFile={onOpenFile}
                />
              ) : (
                <p className="py-2 text-[13px] text-[#9ca3b8]">本轮尚未调用该智能体。</p>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function FilePreview({
  file,
  onQuoteFile,
}: {
  file: WorkspaceFile;
  onQuoteFile?: (file: WorkspaceFile, note?: string) => void;
}) {
  const [loadedContent, setLoadedContent] = useState("");
  const [editedContent, setEditedContent] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [annotating, setAnnotating] = useState(false);
  const [annotationDraft, setAnnotationDraft] = useState("");
  const [spreadsheetRows, setSpreadsheetRows] = useState<string[][]>([]);
  const [previewUrl, setPreviewUrl] = useState("");
  const ext = getExt(file.name) || (file.format ? file.format.toLowerCase() : "");
  const isTextEditable = TEXT_EDITABLE_EXTS.has(ext);
  const effectiveContent = editedContent ?? (loadedContent || file.content || "");

  useEffect(() => {
    let objectUrl = "";
    let cancelled = false;
    const resetTimer = window.setTimeout(() => {
      setLoadedContent("");
      setEditedContent(null);
      setEditing(false);
      setAnnotating(false);
      setAnnotationDraft("");
      setSpreadsheetRows([]);
      setPreviewUrl("");
    }, 0);

    if (!file.file) {
      if ((ext === "csv" || ext === "tsv") && file.content) {
        const rows = parseDelimitedRows(file.content, ext === "tsv" ? "\t" : ",");
        window.setTimeout(() => {
          if (!cancelled) setSpreadsheetRows(rows);
        }, 0);
      }
      return () => {
        cancelled = true;
        window.clearTimeout(resetTimer);
      };
    }

    if (["png", "jpg", "jpeg", "gif", "webp", "svg", "pdf"].includes(ext)) {
      objectUrl = URL.createObjectURL(file.file);
      const urlSnapshot = objectUrl;
      window.setTimeout(() => {
        if (!cancelled) setPreviewUrl(urlSnapshot);
      }, 0);
    } else if (isTextEditable) {
      void file.file.text().then((text) => {
        if (cancelled) return;
        if (ext === "csv" || ext === "tsv") {
          setSpreadsheetRows(parseDelimitedRows(text, ext === "tsv" ? "\t" : ","));
        }
        setLoadedContent(text);
      });
    } else if (ext === "docx" || ext === "xlsx") {
      void import("jszip")
        .then(async ({ default: JSZip }) => {
          const zip = await JSZip.loadAsync(file.file as File);
          const target = ext === "docx" ? "word/document.xml" : "xl/worksheets/sheet1.xml";
          const xmlFile = zip.file(target);
          if (!xmlFile) return;
          const xmlText = await xmlFile.async("text");
          if (cancelled) return;
          const xml = new DOMParser().parseFromString(xmlText, "application/xml");
          if (ext === "docx") {
            const paragraphs = Array.from(xml.getElementsByTagName("w:p")).map((paragraph) =>
              Array.from(paragraph.getElementsByTagName("w:t"))
                .map((node) => node.textContent ?? "")
                .join(""),
            );
            setLoadedContent(paragraphs.join("\n\n"));
          } else {
            const stringsXml = zip.file("xl/sharedStrings.xml");
            const sharedStrings = stringsXml
              ? Array.from(
                  new DOMParser().parseFromString(await stringsXml.async("text"), "application/xml").getElementsByTagName("si"),
                ).map((item) =>
                  Array.from(item.getElementsByTagName("t"))
                    .map((node) => node.textContent ?? "")
                    .join(""),
                )
              : [];
            const rows = Array.from(xml.getElementsByTagName("row")).map((row) =>
              Array.from(row.getElementsByTagName("c")).map((cell) => {
                const rawValue = cell.getElementsByTagName("v")[0]?.textContent ?? cell.textContent ?? "";
                return cell.getAttribute("t") === "s" ? sharedStrings[Number(rawValue)] ?? rawValue : rawValue;
              }),
            );
            setSpreadsheetRows(rows);
          }
        })
        .catch(() => setLoadedContent("暂时无法读取此文件内容。"));
    }

    return () => {
      cancelled = true;
      window.clearTimeout(resetTimer);
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [file.file, file.name, file.content, ext, isTextEditable]);

  const parsedRows = useMemo(() => {
    if (spreadsheetRows.length > 0) return spreadsheetRows;
    if ((ext === "csv" || ext === "tsv") && effectiveContent.trim()) {
      return parseDelimitedRows(effectiveContent, ext === "tsv" ? "\t" : ",");
    }
    if (ext === "xlsx" || ext === "xls" || ext === "csv") {
      return [
        ["名称", "状态", "更新时间"],
        ["示例记录", "已完成", "2026-12-06"],
        [file.name, "可预览", "—"],
      ];
    }
    return [];
  }, [spreadsheetRows, ext, effectiveContent, file.name]);

  const handleCopy = () => {
    const textToCopy = effectiveContent || `${file.name}\n${file.path}`;
    void navigator.clipboard?.writeText(textToCopy);
    toast.success("已复制文件内容");
  };

  const handleDownload = () => {
    if (file.file) {
      const url = URL.createObjectURL(file.file);
      const a = document.createElement("a");
      a.href = url;
      a.download = file.name;
      a.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      return;
    }
    const blob = new Blob([effectiveContent || file.name], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = file.name;
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const renderContent = () => {
    if (editing) {
      return (
        <div className="flex h-full min-h-0 flex-col bg-white p-4">
          <textarea
            value={editedContent ?? effectiveContent}
            onChange={(event) => setEditedContent(event.target.value)}
            className="min-h-0 flex-1 resize-none rounded-[8px] border border-[#dfe2eb] bg-[#fafbfe] p-3 font-mono text-[12px] leading-6 text-[#292f42] outline-none focus:border-[#184ff2]"
            spellCheck={false}
          />
        </div>
      );
    }

    if (previewUrl && ["png", "jpg", "jpeg", "gif", "webp", "svg"].includes(ext)) {
      return (
        <div className="h-full overflow-auto p-4">
          <DocumentFilePreview
            file={{
              id: file.id,
              name: file.name,
              kind: "image",
              imageSrc: previewUrl,
              imageAlt: file.name,
            }}
          />
        </div>
      );
    }

    if (previewUrl && ext === "pdf") {
      return (
        <div className="h-full p-4">
          <iframe title={file.name} src={previewUrl} className="h-full min-h-[32rem] w-full rounded-[8px] border border-[#ebeef5] bg-white" />
        </div>
      );
    }

    if (ext === "html" || ext === "htm") {
      const htmlDoc =
        effectiveContent.trim() ||
        `<main style="font-family:system-ui,-apple-system,sans-serif;padding:32px;color:#292f42"><h1 style="font-size:20px;margin:0 0 12px">${escapeHtml(file.name.replace(/\.[^.]+$/, ""))}</h1><p style="color:#646c85;line-height:1.6">HTML 实时预览已就绪。</p></main>`;
      return (
        <div className="h-full min-h-[360px] p-4">
          <div className="h-full min-h-[360px] overflow-hidden rounded-[8px] border border-[#ebeef5] bg-white">
            <WorkspaceHtmlFilePreview content={htmlDoc} />
          </div>
        </div>
      );
    }

    if (ext === "csv" || ext === "tsv" || ext === "xlsx" || ext === "xls") {
      const sheets: SpreadsheetSheet[] = [{ name: "Sheet1", rows: parsedRows }];
      return (
        <div className="h-full overflow-auto p-4">
          <DocumentFilePreview
            file={{
              id: file.id,
              name: file.name,
              kind: "spreadsheet",
              sheets,
            }}
          />
        </div>
      );
    }

    if (ext === "pdf") {
      return (
        <div className="h-full overflow-auto p-4">
          <DocumentFilePreview
            file={{
              id: file.id,
              name: file.name,
              kind: "pdf",
              pdfPages: buildPdfPages(file.name, effectiveContent),
            }}
          />
        </div>
      );
    }

    if (ext === "docx" || ext === "doc") {
      return (
        <div className="h-full overflow-auto p-4">
          <DocumentFilePreview
            file={{
              id: file.id,
              name: file.name,
              kind: "docx",
              docHtml: buildDocxHtml(file.name, effectiveContent),
            }}
          />
        </div>
      );
    }

    if (ext === "md") {
      const mdContent =
        effectiveContent.trim() ||
        `# ${file.name.replace(/\.[^.]+$/, "")}\n\n文件路径：\`${file.path}\`\n\n暂无更多预览文本。`;
      return (
        <div className="h-full overflow-auto bg-white p-5">
          <SkillFilePreview path={file.name} content={mdContent} />
        </div>
      );
    }

    const inferred = inferPreviewKind(file.name);
    if (inferred === "structured" || inferred === "code" || inferred === "env" || ["tsx", "jsx", "go", "rs", "sh"].includes(ext)) {
      return (
        <div className="h-full overflow-auto bg-white p-4">
          <DocumentFilePreview
            file={{
              id: file.id,
              name: file.name,
              kind: inferred === "structured" ? "structured" : inferred === "env" ? "env" : "code",
              content: effectiveContent || `// ${file.name}`,
              language: ext,
            }}
          />
        </div>
      );
    }

    return (
      <div className="h-full overflow-auto bg-white p-5">
        <DocumentFilePreview
          file={{
            id: file.id,
            name: file.name,
            kind: "plaintext",
            content: effectiveContent || `文件：${file.name}\n路径：${file.path}`,
          }}
        />
      </div>
    );
  };

  return (
    <div className="flex h-full min-h-0 flex-col bg-white">
      {/* Figma 4213:97983 文件子工具栏 */}
      <div className="flex h-10 shrink-0 items-center justify-between gap-2 border-b border-[#ebeef5] px-4">
        <span className="min-w-0 truncate text-[13px] font-medium text-[#292f42]" title={file.path || file.name}>
          {file.name}
        </span>
        <div className="flex shrink-0 items-center gap-1.5">
          {editing ? (
            <>
              <button
                type="button"
                onClick={() => {
                  setEditedContent(null);
                  setEditing(false);
                }}
                className="h-6 rounded-[4px] border border-[#dfe2eb] bg-white px-2.5 text-[12px] text-[#4a5169] transition hover:bg-[#f5f7fc]"
              >
                取消
              </button>
              <button
                type="button"
                onClick={() => {
                  setEditing(false);
                  toast.success("修改已保存到当前会话预览");
                }}
                className="h-6 rounded-[4px] bg-[#184ff2] px-2.5 text-[12px] font-medium text-white transition hover:bg-[#1443cf]"
              >
                保存
              </button>
            </>
          ) : (
            <>
              {isTextEditable ? (
                <button
                  type="button"
                  onClick={() => {
                    setEditedContent(effectiveContent);
                    setEditing(true);
                  }}
                  className="inline-flex h-6 items-center gap-1 rounded-[4px] border border-[#dfe2eb] bg-white px-2.5 text-[12px] text-[#292f42] transition hover:bg-[#f5f7fc]"
                >
                  <Pencil className="h-3 w-3" />
                  <span>编辑</span>
                </button>
              ) : null}
              <button
                type="button"
                onClick={() => setAnnotating((current) => !current)}
                className={cn(
                  "inline-flex h-6 items-center gap-1 rounded-[4px] border px-2.5 text-[12px] transition",
                  annotating
                    ? "border-[#184ff2] bg-[#edf5ff] text-[#184ff2]"
                    : "border-[#dfe2eb] bg-white text-[#292f42] hover:bg-[#f5f7fc]",
                )}
              >
                <MessageSquare className="h-3 w-3" />
                <span>批注</span>
              </button>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    type="button"
                    aria-label="更多文件操作"
                    className="inline-flex h-6 w-6 items-center justify-center rounded-[4px] text-[#646c85] transition hover:bg-[#f5f7fc] hover:text-[#0f131f]"
                  >
                    <MoreHorizontal className="h-3.5 w-3.5" />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-36">
                  <DropdownMenuItem onSelect={() => onQuoteFile?.(file)}>
                    <Paperclip className="h-3.5 w-3.5" />
                    引用到对话
                  </DropdownMenuItem>
                  <DropdownMenuItem onSelect={handleCopy}>
                    <Copy className="h-3.5 w-3.5" />
                    复制内容
                  </DropdownMenuItem>
                  <DropdownMenuItem onSelect={handleDownload}>
                    <Download className="h-3.5 w-3.5" />
                    下载文件
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </>
          )}
        </div>
      </div>

      {annotating ? (
        <div className="flex shrink-0 items-center gap-2 border-b border-[#ebeef5] bg-[#f7f9ff] px-4 py-2">
          <input
            type="text"
            value={annotationDraft}
            onChange={(event) => setAnnotationDraft(event.target.value)}
            placeholder={`为「${file.name}」添加修改意见或引用说明…`}
            className="h-7 min-w-0 flex-1 rounded-[6px] border border-[#dfe2eb] bg-white px-2.5 text-[12px] text-[#292f42] outline-none focus:border-[#184ff2]"
          />
          <button
            type="button"
            onClick={() => {
              onQuoteFile?.(file, annotationDraft.trim());
              setAnnotationDraft("");
              setAnnotating(false);
            }}
            className="h-7 shrink-0 rounded-[6px] bg-[#184ff2] px-3 text-[12px] font-medium text-white hover:bg-[#1443cf]"
          >
            引用到对话
          </button>
        </div>
      ) : null}

      <div className="min-h-0 flex-1 bg-[#f8f9fc]">{renderContent()}</div>
    </div>
  );
}

export function PersonalConversationSidePanel({
  open,
  personalMode = false,
  view,
  panelWidth,
  onPanelWidthChange,
  onViewChange,
  onClose,
  outputs = [],
  tasks = [],
  agents,
  agentDetailRequest,
  filePreviewRequest,
  leadAgentName,
  leadAgentStatus,
  historicalMaterials = [],
  browserOpenRequest,
  onBrowserActivity,
  recordBrowserPageRead = false,
}: PersonalConversationSidePanelProps) {
  const context = usePersonalChatContext();
  const catalog = useOptionalWorkspaceCatalog();
  const router = useRouter();
  const pathname = usePathname();
  const filesRef = useRef<SkillFilesTabHandle>(null);
  const [workspaceFileTabs, setWorkspaceFileTabs] = useState<string[]>([]);
  const [workspaceActiveFilePath, setWorkspaceActiveFilePath] = useState<string | null>(null);
  const materials = useMemo(() => {
    const byId = new Map<string, PersonalChatAttachment>();
    [...historicalMaterials, ...(context?.attachments ?? [])].forEach((item) => {
      const key = item.source === "workspace" ? `workspace-path:${item.path ?? item.name}` : item.id;
      byId.set(key, item);
    });
    return [...byId.values()];
  }, [context?.attachments, historicalMaterials]);
  const [sessionFileQuery, setSessionFileQuery] = useState("");
  const [sessionFileSearchOpen, setSessionFileSearchOpen] = useState(false);
  const [openMoreMenuKey, setOpenMoreMenuKey] = useState<string | null>(null);
  const [deletedOutputIds, setDeletedOutputIds] = useState<Set<string>>(() => new Set());
  const [pendingDeleteOutput, setPendingDeleteOutput] = useState<ConversationPanelFile | null>(null);
  const [openFiles, setOpenFiles] = useState<WorkspaceFile[]>([]);
  const [activeFileId, setActiveFileId] = useState("");
  const [fileReturnView, setFileReturnView] = useState<PersonalPanelView>("workspace");
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [summarySectionHeight, setSummarySectionHeight] = useState(0);
  const [currentProgressVisible, setCurrentProgressVisible] = useState(true);
  const [collapsedSummarySections, setCollapsedSummarySections] = useState<Record<SummarySectionKey, boolean>>({
    tasks: false,
    taskList: false,
    subagents: false,
    outputs: false,
    materials: false,
  });
  const resizingPointerId = useRef<number | null>(null);
  const fileTabsRef = useRef<HTMLDivElement | null>(null);
  const summaryContentRef = useRef<HTMLDivElement | null>(null);
  const sessionFileSearchRef = useRef<HTMLInputElement | null>(null);
  const taskListRef = useRef<HTMLDivElement | null>(null);
  const subagentListRef = useRef<HTMLDivElement | null>(null);
  const processListManuallyScrolled = useRef(false);
  const lastAgentDetailRequestId = useRef<number | null>(null);
  const lastFilePreviewRequestId = useRef<number | null>(null);

  const activeSpace = catalog?.activeSpace;
  const workspaceFiles = useMemo(() => {
    if (activeSpace) {
      return activeSpace.files
        .filter((item) => !item.path.endsWith("/"))
        .map((item) => ({
          id: item.path,
          name: skillFileBaseName(item.path),
          path: item.path,
          sizeLabel: item.sizeLabel ?? "",
          content: item.content,
        }));
    }
    return flattenLegacyFiles(CLAW_CLIENT_WORKSPACE_ROOT);
  }, [activeSpace]);

  const sortedOutputs = useMemo(
    () =>
      [...outputs].sort((a, b) => {
        const aTime = typeof a.updatedAt === "number" ? a.updatedAt : Date.parse(a.updatedAt ?? "");
        const bTime = typeof b.updatedAt === "number" ? b.updatedAt : Date.parse(b.updatedAt ?? "");
        if (Number.isFinite(aTime) && Number.isFinite(bTime) && aTime !== bTime) return bTime - aTime;
        return outputs.indexOf(b) - outputs.indexOf(a);
      }),
    [outputs],
  );
  const availableOutputs = useMemo(() => sortedOutputs.filter((file) => !deletedOutputIds.has(file.id)), [deletedOutputIds, sortedOutputs]);
  const normalizedSessionFileQuery = sessionFileQuery.trim().toLowerCase();
  const filteredOutputs = useMemo(
    () =>
      normalizedSessionFileQuery
        ? availableOutputs.filter((file) => `${file.name} ${file.path} ${file.source ?? ""}`.toLowerCase().includes(normalizedSessionFileQuery))
        : availableOutputs,
    [availableOutputs, normalizedSessionFileQuery],
  );
  const filteredMaterials = useMemo(
    () =>
      normalizedSessionFileQuery
        ? materials.filter((file) => `${file.name} ${file.path ?? ""} ${file.source ?? ""}`.toLowerCase().includes(normalizedSessionFileQuery))
        : materials,
    [materials, normalizedSessionFileQuery],
  );
  const summarySections = useMemo(
    () => [
      ...(tasks.length ? [{ key: "tasks" as const, count: tasks.length }] : []),
      ...(outputs.length ? [{ key: "outputs" as const, count: outputs.length }] : []),
      ...(materials.length ? [{ key: "materials" as const, count: materials.length }] : []),
    ],
    [materials.length, outputs.length, tasks.length],
  );
  const taskItems = useMemo(() => (personalMode ? [] : tasks.filter((item) => item.kind !== "subagent")), [personalMode, tasks]);
  const subagentItems = useMemo(() => tasks.filter((item) => item.kind === "subagent"), [tasks]);
  const collaborationAgents = useMemo(() => agents ?? subagentItems, [agents, subagentItems]);
  const sortedCollaborationAgents = useMemo(
    () =>
      [...collaborationAgents].sort((a, b) => {
        const rank = (item: ConversationPanelTask) => (item.status === "running" ? 0 : item.status === "failed" ? 1 : item.status === "pending" ? 2 : 3);
        return rank(a) - rank(b);
      }),
    [collaborationAgents],
  );
  const sortedSubagentItems = useMemo(
    () =>
      [...subagentItems].sort((a, b) => {
        const aTime = typeof a.updatedAt === "number" ? a.updatedAt : Date.parse(a.updatedAt ?? "");
        const bTime = typeof b.updatedAt === "number" ? b.updatedAt : Date.parse(b.updatedAt ?? "");
        if (Number.isFinite(aTime) && Number.isFinite(bTime) && aTime !== bTime) return bTime - aTime;
        return 0;
      }),
    [subagentItems],
  );

  const hasSubAgents = sortedCollaborationAgents.length > 0;
  const hasRunningSubAgent = sortedCollaborationAgents.some((agent) => agent.status === "running");
  const hasArtifacts = availableOutputs.length > 0;

  const currentProgressItem =
    taskItems.find((item) => item.status === "running") ??
    subagentItems.find((item) => item.status === "running") ??
    [...taskItems].reverse().find((item) => item.status === "done") ??
    [...subagentItems].reverse().find((item) => item.status === "done") ??
    taskItems.find((item) => item.status === "pending") ??
    subagentItems[0];
  const currentProgressTaskIndex = taskItems.findIndex((item) => item.id === currentProgressItem?.id);
  const currentProgressSubagentIndex = sortedSubagentItems.findIndex((item) => item.id === currentProgressItem?.id);
  const completedTaskCount = taskItems.filter((item) => item.status === "done").length;
  const currentProgressListCollapsed =
    currentProgressItem?.kind === "subagent" ? collapsedSummarySections.subagents : collapsedSummarySections.taskList;
  const showCurrentProgressLocator = Boolean(currentProgressItem) && !currentProgressListCollapsed && !currentProgressVisible;

  const summaryLayout = useMemo(() => {
    const sectionChromeHeight =
      32 * summarySections.length +
      12 * Math.max(0, summarySections.length - 1) +
      (tasks.length && !collapsedSummarySections.tasks ? PROCESS_STATUS_HEIGHT + (subagentItems.length ? PROCESS_TABS_HEIGHT : 0) : 0);
    const availableListHeight = Math.max(0, summarySectionHeight - 32 - sectionChromeHeight);
    return allocateSummaryRows(availableListHeight, summarySections, collapsedSummarySections);
  }, [collapsedSummarySections, subagentItems.length, summarySectionHeight, summarySections, tasks.length]);

  const activeFile = openFiles.find((file) => file.id === activeFileId) ?? openFiles[0];

  // personalMode 下严格归一化视图：默认“资料库”，没有子智能体不展示协作，没有产物不展示产物。
  const effectiveView: PersonalPanelView = useMemo(() => {
    if (!personalMode) return view;
    if (view === "file") {
      if (openFiles.length > 0) return "file";
      return "workspace";
    }
    if (view === "collaboration") return hasSubAgents ? "collaboration" : "workspace";
    if (view === "files") return hasArtifacts ? "files" : "workspace";
    if (view === "summary" || view === "execution") return "workspace";
    return view;
  }, [hasArtifacts, hasSubAgents, openFiles.length, personalMode, view]);

  const activePrimaryView: PersonalPanelView = personalMode
    ? effectiveView === "file"
      ? fileReturnView === "collaboration" && hasSubAgents
        ? "collaboration"
        : fileReturnView === "files" && hasArtifacts
          ? "files"
          : "workspace"
      : effectiveView
    : view === "file"
      ? fileReturnView
      : view;

  const showExecution = personalMode ? activePrimaryView === "collaboration" && effectiveView === "collaboration" : view === "summary";
  const showSessionFiles = personalMode ? activePrimaryView === "files" && effectiveView === "files" : view === "summary";

  const executionLayout = useMemo(() => {
    const hasTaskList = taskItems.length > 0;
    const hasSubagents = sortedCollaborationAgents.length > 0;
    const groupCount = Number(hasTaskList) + Number(hasSubagents);
    const chromeHeight = 32 + groupCount * 32 + Math.max(0, groupCount - 1) * 12;
    const availableHeight = Math.max(0, summarySectionHeight - 32 - chromeHeight);
    const sections = [
      ...(hasTaskList ? [{ key: "taskList" as const, count: taskItems.length }] : []),
      ...(hasSubagents ? [{ key: "subagents" as const, count: sortedCollaborationAgents.length }] : []),
    ];
    return allocateSummaryRows(availableHeight, sections, collapsedSummarySections);
  }, [collapsedSummarySections, sortedCollaborationAgents.length, summarySectionHeight, taskItems.length]);

  const filesLayout = useMemo(() => {
    const sections = [...(filteredOutputs.length ? [{ key: "outputs" as const, count: filteredOutputs.length }] : [])];
    const chromeHeight = 32 + (sessionFileSearchOpen ? 36 : 0);
    return allocateSummaryRows(Math.max(0, summarySectionHeight - 32 - chromeHeight), sections, collapsedSummarySections);
  }, [collapsedSummarySections, filteredOutputs.length, sessionFileSearchOpen, summarySectionHeight]);

  const activeLayout = personalMode ? (showExecution ? executionLayout : filesLayout) : summaryLayout;

  function syncCurrentProgressVisibility() {
    const list = currentProgressItem?.kind === "subagent" ? subagentListRef.current : taskListRef.current;
    const container = activeLayout.fallbackToPanelScroll ? summaryContentRef.current : list;
    const index = currentProgressItem?.kind === "subagent" ? currentProgressSubagentIndex : currentProgressTaskIndex;
    const row = index >= 0 ? (list?.children[index] as HTMLElement | undefined) : undefined;
    if (!container || !row) {
      setCurrentProgressVisible(false);
      return;
    }
    const containerRect = container.getBoundingClientRect();
    const rowRect = row.getBoundingClientRect();
    setCurrentProgressVisible(rowRect.bottom > containerRect.top && rowRect.top < containerRect.bottom);
  }

  function markProgressListManuallyScrolled() {
    processListManuallyScrolled.current = true;
    syncCurrentProgressVisibility();
  }

  function locateCurrentProgress() {
    if (!currentProgressItem) return;
    const isSubagent = currentProgressItem.kind === "subagent";
    setCollapsedSummarySections((current) => ({
      ...current,
      ...(isSubagent ? { subagents: false } : { taskList: false }),
    }));
    requestAnimationFrame(() => {
      const container = isSubagent ? subagentListRef.current : taskListRef.current;
      const index = isSubagent ? currentProgressSubagentIndex : currentProgressTaskIndex;
      if (index >= 0) container?.children[index]?.scrollIntoView({ block: "nearest", behavior: "smooth" });
      setCurrentProgressVisible(true);
    });
  }

  const handleWorkspaceTabsChange = useCallback((tabs: string[], activePath: string | null) => {
    setWorkspaceFileTabs(tabs);
    setWorkspaceActiveFilePath(activePath);
  }, []);

  const visibleWorkspaceFileTabs = activeSpace ? workspaceFileTabs : [];
  const visibleWorkspaceActiveFilePath = activeSpace ? workspaceActiveFilePath : null;

  useEffect(() => {
    if (!isFullscreen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setIsFullscreen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isFullscreen]);

  useLayoutEffect(() => {
    const element = summaryContentRef.current;
    if (!element) return;
    const updateHeight = () => setSummarySectionHeight(element.getBoundingClientRect().height);
    updateHeight();
    const observer = new ResizeObserver(updateHeight);
    observer.observe(element);
    return () => observer.disconnect();
  }, [open, effectiveView, isFullscreen]);

  useEffect(() => {
    if (sessionFileSearchOpen) sessionFileSearchRef.current?.focus();
  }, [sessionFileSearchOpen]);

  useEffect(() => {
    fileTabsRef.current?.querySelector<HTMLElement>('[data-active="true"]')?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [activeFileId, openFiles.length, effectiveView, visibleWorkspaceActiveFilePath, visibleWorkspaceFileTabs.length]);

  useEffect(() => {
    if (!open || (personalMode ? effectiveView !== "collaboration" : view !== "summary") || (!personalMode && collapsedSummarySections.tasks)) return;
    processListManuallyScrolled.current = false;
    if (activeLayout.fallbackToPanelScroll) return;
    requestAnimationFrame(() => {
      if (currentProgressItem?.kind === "subagent" && currentProgressSubagentIndex >= 0 && !collapsedSummarySections.subagents) {
        subagentListRef.current?.children[currentProgressSubagentIndex]?.scrollIntoView({ block: "nearest" });
      } else if (currentProgressTaskIndex >= 0 && !collapsedSummarySections.taskList) {
        taskListRef.current?.children[currentProgressTaskIndex]?.scrollIntoView({ block: "nearest" });
      }
    });
  }, [
    activeLayout.fallbackToPanelScroll,
    collapsedSummarySections.subagents,
    collapsedSummarySections.taskList,
    collapsedSummarySections.tasks,
    currentProgressItem?.id,
    currentProgressItem?.kind,
    currentProgressSubagentIndex,
    currentProgressTaskIndex,
    effectiveView,
    open,
    personalMode,
    view,
  ]);

  const openFile = useCallback(
    (file: WorkspaceFile) => {
      if (effectiveView !== "file") {
        setFileReturnView(
          activePrimaryView === "collaboration"
            ? "collaboration"
            : activePrimaryView === "files"
              ? "files"
              : "workspace",
        );
      }
      setOpenFiles((current) =>
        current.some((item) => item.id === file.id)
          ? current.map((item) => (item.id === file.id ? { ...item, ...file } : item))
          : [...current, file],
      );
      setActiveFileId(file.id);
      onViewChange("file");
    },
    [activePrimaryView, effectiveView, onViewChange],
  );

  const openFileFromRequest = useCallback(
    (req: SidebarFileRequest) => {
      const matchedOutput = availableOutputs.find((o) => o.name === req.name || o.id === req.id);
      const matchedWorkspace = workspaceFiles.find((w) => w.name === req.name || w.path === req.path);
      const workspaceRawContent =
        matchedWorkspace && "content" in matchedWorkspace ? (matchedWorkspace as { content?: string }).content : undefined;
      openFile({
        id: req.id ?? matchedOutput?.id ?? `preview-file:${req.name}`,
        name: req.name,
        path: req.path ?? matchedOutput?.path ?? matchedWorkspace?.path ?? req.name,
        sizeLabel: req.size ?? matchedOutput?.size ?? matchedWorkspace?.sizeLabel ?? "",
        content: req.content ?? matchedOutput?.content ?? workspaceRawContent,
        format: req.format ?? matchedOutput?.format,
        file: req.file ?? matchedOutput?.file,
      });
    },
    [availableOutputs, openFile, workspaceFiles],
  );

  useEffect(() => {
    if (!agentDetailRequest || lastAgentDetailRequestId.current === agentDetailRequest.requestId) return;
    const task = sortedCollaborationAgents.find(
      (item) => item.id === agentDetailRequest.taskId || item.agentName === agentDetailRequest.taskId || item.title.includes(agentDetailRequest.taskId),
    );
    if (!task) return;
    const recordName = task.agentName ?? task.title.replace(/^子智能体：/, "");
    const recordFile: WorkspaceFile = {
      id: `subagent-record:${task.id}`,
      name: recordName,
      path: `协作 / ${recordName}`,
      sizeLabel: "智能体详情",
      subagentTask: task,
    };
    lastAgentDetailRequestId.current = agentDetailRequest.requestId;
    const frame = window.requestAnimationFrame(() => {
      setFileReturnView("collaboration");
      setOpenFiles((current) =>
        current.some((item) => item.id === recordFile.id)
          ? current.map((item) => (item.id === recordFile.id ? { ...item, ...recordFile } : item))
          : [...current, recordFile],
      );
      setActiveFileId(recordFile.id);
      onViewChange("file");
    });
    return () => window.cancelAnimationFrame(frame);
  }, [agentDetailRequest, onViewChange, sortedCollaborationAgents]);

  useEffect(() => {
    if (!filePreviewRequest || lastFilePreviewRequestId.current === filePreviewRequest.requestId) return;
    lastFilePreviewRequestId.current = filePreviewRequest.requestId;
    const frame = window.requestAnimationFrame(() => {
      openFileFromRequest(filePreviewRequest.file);
    });
    return () => window.cancelAnimationFrame(frame);
  }, [filePreviewRequest, openFileFromRequest]);

  function closeFile(fileId: string) {
    const next = openFiles.filter((file) => file.id !== fileId);
    setOpenFiles(next);
    if (activeFileId === fileId) setActiveFileId(next[next.length - 1]?.id ?? "");
    if (next.length === 0) onViewChange(personalMode ? fileReturnView : "summary");
  }

  function referenceFile(file: WorkspaceFile, note?: string) {
    context?.addAttachments([
      {
        id: `workspace:${file.id}`,
        name: file.name,
        source: file.file ? "upload" : "workspace",
        path: file.path,
        sizeLabel: file.sizeLabel,
        file: file.file,
      },
    ]);
    if (note) {
      void navigator.clipboard?.writeText(`针对「${file.name}」的批注：${note}`);
      toast.success(`已引用「${file.name}」并复制批注`);
    } else {
      toast.success(`已将「${file.name}」加入对话引用`);
    }
  }

  function downloadAttachment(file: File) {
    const url = URL.createObjectURL(file);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = file.name;
    anchor.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function confirmDeleteOutput() {
    if (!pendingDeleteOutput) return;
    const outputId = pendingDeleteOutput.id;
    setDeletedOutputIds((current) => new Set(current).add(outputId));
    if (openFiles.some((file) => file.id === outputId)) closeFile(outputId);
    setPendingDeleteOutput(null);
    toast.success("已从本次会话和工作空间移除该产物");
  }

  function selectPrimaryView(id: PersonalPanelView) {
    if (id === "workspace") {
      filesRef.current?.hidePreview();
    }
    onViewChange(id);
  }

  function closePanel() {
    setIsFullscreen(false);
    onClose();
  }

  function clampPanelWidth(width: number) {
    const maxWidth = Math.max(320, Math.min(window.innerWidth * 0.56, 920));
    return Math.round(Math.min(maxWidth, Math.max(320, width)));
  }

  function resizePanel(clientX: number) {
    onPanelWidthChange(clampPanelWidth(window.innerWidth - clientX));
  }

  const headerTitleText =
    effectiveView === "workspace"
      ? "资料库"
      : effectiveView === "files"
        ? "产物"
        : effectiveView === "collaboration"
          ? "子智能体"
          : "文件预览";

  return (
    <>
      <aside
        className={cn(
          "relative min-h-0 shrink-0 flex-row border-l border-[#dfe2eb] bg-white",
          open ? "flex" : "hidden",
          isFullscreen && "fixed inset-0 z-[60] h-screen w-screen min-w-0 border-0 shadow-2xl",
        )}
        style={!isFullscreen ? { width: `min(${panelWidth}px, 52%)`, minWidth: 300 } : undefined}
        aria-label="会话右侧区域"
      >
        {!isFullscreen ? (
          <div
            role="separator"
            aria-label="调整侧栏宽度"
            aria-orientation="vertical"
            aria-valuemin={320}
            aria-valuemax={920}
            aria-valuenow={panelWidth}
            aria-valuetext={`${panelWidth} 像素`}
            tabIndex={0}
            onKeyDown={(event) => {
              if (event.key === "ArrowLeft") {
                event.preventDefault();
                onPanelWidthChange(clampPanelWidth(panelWidth + 24));
              } else if (event.key === "ArrowRight") {
                event.preventDefault();
                onPanelWidthChange(clampPanelWidth(panelWidth - 24));
              }
            }}
            onPointerDown={(event) => {
              event.preventDefault();
              resizingPointerId.current = event.pointerId;
              event.currentTarget.setPointerCapture(event.pointerId);
            }}
            onPointerMove={(event) => {
              if (resizingPointerId.current === event.pointerId) resizePanel(event.clientX);
            }}
            onPointerUp={(event) => {
              if (resizingPointerId.current === event.pointerId) resizingPointerId.current = null;
            }}
            onLostPointerCapture={() => {
              resizingPointerId.current = null;
            }}
            className="group absolute inset-y-0 left-0 z-20 w-2 -translate-x-1/2 cursor-col-resize touch-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-400"
          >
            <span className="absolute inset-y-0 left-1/2 w-px -translate-x-1/2 bg-transparent transition-colors group-hover:bg-blue-400 group-focus-visible:bg-blue-500" />
          </div>
        ) : null}

        {/* Figma 4213:97941 左侧 48px 竖向图标栏（条件显隐：默认仅资料库；召唤子智能体才显示子智能体；产生产物才显示产物+角标） */}
        {personalMode ? (
          <div
            role="tablist"
            aria-orientation="vertical"
            aria-label="会话侧栏内容"
            className="flex w-12 shrink-0 flex-col items-center gap-1.5 border-r border-[#ebeef5] bg-white py-2.5"
          >
            {hasSubAgents ? (
              <button
                type="button"
                role="tab"
                aria-label="子智能体"
                aria-selected={activePrimaryView === "collaboration"}
                title="子智能体"
                onClick={() => selectPrimaryView("collaboration")}
                className={cn(
                  "relative flex h-8 w-8 items-center justify-center rounded-[8px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#184ff2]",
                  activePrimaryView === "collaboration"
                    ? "bg-[rgba(15,19,31,0.06)] text-[#0f131f]"
                    : "text-[#4a5169] hover:bg-[rgba(15,19,31,0.04)] hover:text-[#0f131f]",
                )}
              >
                <SubAgentRailIcon className="h-4 w-4" />
                {hasRunningSubAgent ? (
                  <span className="absolute right-1 top-1 h-1.5 w-1.5 rounded-full bg-[#184ff2]" aria-hidden="true" />
                ) : null}
              </button>
            ) : null}

            {hasArtifacts ? (
              <button
                type="button"
                role="tab"
                aria-label={`产物 (${availableOutputs.length})`}
                aria-selected={activePrimaryView === "files"}
                title={`产物 · ${availableOutputs.length}`}
                onClick={() => selectPrimaryView("files")}
                className={cn(
                  "relative flex h-8 w-8 items-center justify-center rounded-[8px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#184ff2]",
                  activePrimaryView === "files"
                    ? "bg-[rgba(15,19,31,0.06)] text-[#0f131f]"
                    : "text-[#4a5169] hover:bg-[rgba(15,19,31,0.04)] hover:text-[#0f131f]",
                )}
              >
                <FileText className="h-4 w-4" strokeWidth={1.5} />
                <span className="absolute -right-0.5 -top-0.5 flex h-[15px] min-w-[15px] items-center justify-center rounded-full bg-[#184ff2] px-1 text-[10px] font-medium leading-none text-white">
                  {availableOutputs.length}
                </span>
              </button>
            ) : null}

            <button
              type="button"
              role="tab"
              aria-label="浏览器"
              aria-selected={activePrimaryView === "browser"}
              title="浏览器"
              onClick={() => selectPrimaryView("browser")}
              className={cn(
                "flex h-8 w-8 items-center justify-center rounded-[8px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#184ff2]",
                activePrimaryView === "browser" ? "bg-[rgba(15,19,31,0.06)] text-[#0f131f]" : "text-[#4a5169] hover:bg-[rgba(15,19,31,0.04)]",
              )}
            ><Globe2 className="h-4 w-4" strokeWidth={1.5} /></button>
            <button
              type="button"
              role="tab"
              aria-label="资料库"
              aria-selected={activePrimaryView === "workspace"}
              title="资料库"
              onClick={() => selectPrimaryView("workspace")}
              className={cn(
                "relative flex h-8 w-8 items-center justify-center rounded-[8px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#184ff2]",
                activePrimaryView === "workspace"
                  ? "bg-[rgba(15,19,31,0.06)] text-[#0f131f]"
                  : "text-[#4a5169] hover:bg-[rgba(15,19,31,0.04)] hover:text-[#0f131f]",
              )}
            >
              <LibraryRailIcon className="h-4 w-4" />
            </button>
          </div>
        ) : null}

        <div className="flex min-w-0 flex-1 flex-col bg-white">
          {/* Figma 4213:97959 顶部 bar */}
          <div className="flex h-14 min-w-0 shrink-0 items-center gap-2 border-b border-[#ebeef5] px-4">
            {!personalMode ? (
              <div className="flex shrink-0 items-center gap-1">
                <button
                  type="button"
                  onClick={() => selectPrimaryView("summary")}
                  className={cn(
                    "shrink-0 rounded-md px-2.5 py-1.5 text-xs",
                    view === "summary" ? "bg-blue-50 font-medium text-blue-700" : "text-slate-500 hover:bg-slate-50",
                  )}
                >
                  摘要
                </button>
                <button
                  type="button"
                  onClick={() => selectPrimaryView("workspace")}
                  className={cn(
                    "shrink-0 rounded-md px-2.5 py-1.5 text-xs",
                    view === "workspace" ? "bg-blue-50 font-medium text-blue-700" : "text-slate-500 hover:bg-slate-50",
                  )}
                >
                  工作空间
                </button>
              </div>
            ) : null}

            <div
              ref={fileTabsRef}
              aria-label="侧栏视图与已打开的文件"
              className="flex min-w-0 flex-1 touch-pan-x items-center gap-1.5 overflow-x-auto overscroll-x-contain [scrollbar-width:thin] [scrollbar-color:#cbd5e1_transparent]"
            >
              {effectiveView === "workspace" && visibleWorkspaceFileTabs.length > 0 ? (
                <div className="workspace-preview-tabs workspace-chat__tabs-files" role="tablist" aria-label="已打开的工作空间文件">
                  {visibleWorkspaceFileTabs.map((path) => {
                    const active = path === visibleWorkspaceActiveFilePath && effectiveView === "workspace";
                    const name = entryName(path);
                    return (
                      <div key={path} data-active={active} className={cn("workspace-preview-tab", active && "is-active")}>
                        <button
                          type="button"
                          role="tab"
                          aria-selected={active}
                          title={path}
                          onClick={() => {
                            onViewChange("workspace");
                            filesRef.current?.openTab(path);
                          }}
                        >
                          <FileGlyph path={path} />
                          <span>{name}</span>
                        </button>
                        <button
                          type="button"
                          className="workspace-preview-tab__close"
                          aria-label={`关闭 ${name}`}
                          title="关闭"
                          onClick={() => filesRef.current?.closeFileTab(path)}
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              ) : effectiveView === "file" && openFiles.length > 0 ? (
                openFiles.map((file) => {
                  const isActive = activeFile?.id === file.id;
                  return (
                    <div
                      key={file.id}
                      data-active={isActive}
                      className={cn(
                        "flex h-[26px] max-w-[190px] shrink-0 items-center gap-1.5 rounded-[4px] border px-2 transition-colors",
                        isActive
                          ? "border-[#ebeef5] bg-[#f5f7fc] text-[#0f131f]"
                          : "border-transparent bg-transparent text-[#646c85] hover:bg-[#f5f7fc]",
                      )}
                    >
                      <button
                        type="button"
                        title={file.name}
                        onClick={() => {
                          setActiveFileId(file.id);
                          onViewChange("file");
                        }}
                        className="flex min-w-0 items-center gap-1.5 text-left"
                      >
                        {file.subagentTask ? (
                          <SubAgentRailIcon className="h-3.5 w-3.5 shrink-0 text-[#184ff2]" />
                        ) : (
                          <AttachmentFileBadge name={file.name} format={file.format} className="h-4 w-4 rounded-[3px]" iconClassName="h-3 w-3" />
                        )}
                        <span className={cn("truncate text-[12px]", isActive && "font-medium")}>{file.name}</span>
                      </button>
                      <button
                        type="button"
                        aria-label={`关闭${file.name}`}
                        onClick={() => closeFile(file.id)}
                        className="shrink-0 rounded text-[#9ca3b8] hover:text-[#292f42]"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  );
                })
              ) : personalMode ? (
                <div className="flex items-center gap-2">
                  <span className="text-[14px] font-medium text-[#0f131f]">{headerTitleText}</span>
                  {effectiveView === "files" && hasArtifacts ? (
                    <span className="rounded-full bg-[#f5f7fc] px-2 py-0.5 text-[11px] text-[#646c85]">
                      {availableOutputs.length}
                    </span>
                  ) : null}
                  {effectiveView === "collaboration" && hasSubAgents ? (
                    <span className="rounded-full bg-[#f5f7fc] px-2 py-0.5 text-[11px] text-[#646c85]">
                      {sortedCollaborationAgents.length}
                    </span>
                  ) : null}
                </div>
              ) : null}
            </div>

            <div className="ml-auto flex shrink-0 items-center gap-1">
              <button
                type="button"
                aria-label={isFullscreen ? "退出全屏" : "全屏显示"}
                title={isFullscreen ? "退出全屏" : "全屏显示"}
                onClick={() => setIsFullscreen((current) => !current)}
                className="flex h-7 w-7 items-center justify-center rounded-[6px] text-[#646c85] hover:bg-[rgba(15,19,31,0.04)] hover:text-[#0f131f] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#184ff2]"
              >
                {isFullscreen ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
              </button>
              <button
                type="button"
                aria-label="收起会话侧栏"
                title="收起会话侧栏"
                onClick={closePanel}
                className="flex h-7 w-7 items-center justify-center rounded-[6px] text-[#646c85] hover:bg-[rgba(15,19,31,0.04)] hover:text-[#0f131f] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#184ff2]"
              >
                <PanelRightClose className="h-4 w-4" />
              </button>
            </div>
          </div>

          {personalMode ? (
            <div className={cn("min-h-0 flex-1 flex-col", effectiveView === "browser" ? "flex" : "hidden")}>
              <LiveBrowserSurface openRequest={browserOpenRequest} onActivity={onBrowserActivity} readAfterOpen={recordBrowserPageRead} />
            </div>
          ) : null}
          {/* 协作（子智能体）/ 产物 / 摘要列表视图 */}
          {effectiveView === "summary" || effectiveView === "execution" || effectiveView === "collaboration" || effectiveView === "files" ? (
            <div
              ref={summaryContentRef}
              onScroll={personalMode && effectiveView === "collaboration" ? syncCurrentProgressVisibility : undefined}
              onWheel={personalMode && effectiveView === "collaboration" ? markProgressListManuallyScrolled : undefined}
              className={cn("min-h-0 flex-1 p-4", activeLayout.fallbackToPanelScroll ? "overflow-y-auto" : "overflow-hidden")}
            >
              {(showExecution && (tasks.length > 0 || personalMode)) || (showSessionFiles && (personalMode || outputs.length > 0 || materials.length > 0)) ? (
                <div className="flex flex-col gap-3">
                  {personalMode && showSessionFiles ? (
                    <div className="flex h-8 shrink-0 items-center gap-2 px-1">
                      <span className="min-w-0 flex-1 text-[13px] font-medium text-[#646c85]">
                        本次会话产物 ({filteredOutputs.length})
                      </span>
                      <button
                        type="button"
                        aria-label={sessionFileSearchOpen ? "关闭产物搜索" : "搜索产物"}
                        title={sessionFileSearchOpen ? "关闭搜索" : "搜索产物"}
                        onClick={() => {
                          if (sessionFileSearchOpen) {
                            setSessionFileSearchOpen(false);
                            setSessionFileQuery("");
                          } else {
                            setSessionFileSearchOpen(true);
                          }
                        }}
                        className={cn(
                          "flex h-7 w-7 shrink-0 items-center justify-center rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#184ff2]",
                          sessionFileSearchOpen ? "bg-[#edf5ff] text-[#184ff2]" : "text-[#646c85] hover:bg-[#f5f7fc] hover:text-[#0f131f]",
                        )}
                      >
                        {sessionFileSearchOpen ? <X className="h-4 w-4" /> : <Search className="h-4 w-4" />}
                      </button>
                    </div>
                  ) : null}

                  {personalMode && showSessionFiles && sessionFileSearchOpen ? (
                    <label className="flex h-9 shrink-0 items-center gap-2 rounded-[8px] border border-[#dfe2eb] px-2.5 focus-within:border-[#184ff2]">
                      <Search className="h-4 w-4 shrink-0 text-[#9ca3b8]" />
                      <input
                        ref={sessionFileSearchRef}
                        value={sessionFileQuery}
                        onChange={(event) => setSessionFileQuery(event.target.value)}
                        placeholder="搜索产物名称"
                        className="min-w-0 flex-1 bg-transparent text-xs outline-none placeholder:text-[#9ca3b8]"
                      />
                      {sessionFileQuery ? (
                        <button type="button" aria-label="清除搜索词" onClick={() => setSessionFileQuery("")} className="text-[#9ca3b8] hover:text-[#292f42]">
                          <X className="h-3.5 w-3.5" />
                        </button>
                      ) : null}
                    </label>
                  ) : null}

                  {showExecution && (tasks.length > 0 || personalMode) ? (
                    <section className="shrink-0 space-y-3">
                      {!personalMode ? (
                        <SummarySectionHeader
                          title="进程"
                          count={tasks.length}
                          expanded={!collapsedSummarySections.tasks}
                          onToggle={() => setCollapsedSummarySections((current) => ({ ...current, tasks: !current.tasks }))}
                        />
                      ) : null}
                      {personalMode || !collapsedSummarySections.tasks ? (
                        <>
                          {!personalMode ? (
                            <div className="mb-2 rounded-md border border-slate-100 bg-slate-50/70 px-2.5 py-2" aria-live="polite">
                              <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
                                {currentProgressItem?.status === "running" ? (
                                  <LoaderCircle className="h-3 w-3 animate-spin text-blue-500" />
                                ) : currentProgressItem?.status === "done" ? (
                                  <CheckCircle2 className="h-3 w-3 text-emerald-500" />
                                ) : (
                                  <Circle className="h-3 w-3 text-slate-400" />
                                )}
                                <span>
                                  {currentProgressItem?.status === "running"
                                    ? "当前进行"
                                    : currentProgressItem?.status === "done"
                                      ? "最近完成"
                                      : "待开始"}
                                </span>
                                {taskItems.length ? <span className="ml-auto tabular-nums">{completedTaskCount}/{taskItems.length} 项完成</span> : null}
                                {currentProgressItem ? (
                                  <button
                                    type="button"
                                    aria-label="定位当前进程"
                                    title="定位当前进程"
                                    onClick={() => {
                                      requestAnimationFrame(() => {
                                        if (currentProgressItem.kind === "subagent") {
                                          setCollapsedSummarySections((current) => ({ ...current, subagents: false }));
                                          subagentListRef.current?.children[currentProgressSubagentIndex]?.scrollIntoView({ block: "nearest", behavior: "smooth" });
                                        } else {
                                          setCollapsedSummarySections((current) => ({ ...current, taskList: false }));
                                          taskListRef.current?.children[currentProgressTaskIndex]?.scrollIntoView({ block: "nearest", behavior: "smooth" });
                                        }
                                      });
                                    }}
                                    className="inline-flex h-5 shrink-0 items-center gap-1 rounded px-1 text-[11px] text-blue-600 hover:bg-blue-50"
                                  >
                                    <LocateFixed className="h-3 w-3" />
                                    定位
                                  </button>
                                ) : null}
                              </div>
                              <div className="mt-1 truncate text-[13px] font-medium text-slate-700" title={currentProgressItem?.title ?? "暂无进程"}>
                                {currentProgressItem?.title ?? "暂无进程"}
                              </div>
                            </div>
                          ) : null}

                          {taskItems.length > 0 ? (
                            <section className="shrink-0">
                              <SummarySectionHeader
                                title="任务清单"
                                count={taskItems.length}
                                expanded={!collapsedSummarySections.taskList}
                                onToggle={() => setCollapsedSummarySections((current) => ({ ...current, taskList: !current.taskList }))}
                              />
                              {!collapsedSummarySections.taskList ? (
                                <div
                                  ref={taskListRef}
                                  className={cn("overflow-x-hidden", activeLayout.fallbackToPanelScroll ? "overflow-y-visible" : "overflow-y-auto")}
                                  style={activeLayout.fallbackToPanelScroll ? undefined : { maxHeight: activeLayout.rows.taskList * SUMMARY_ROW_HEIGHTS.taskList }}
                                  aria-label="任务清单"
                                  onScroll={personalMode ? syncCurrentProgressVisibility : undefined}
                                >
                                  {taskItems.map((task) => {
                                    const StatusIcon =
                                      task.status === "done" ? CheckCircle2 : task.status === "running" ? LoaderCircle : task.status === "failed" ? X : Circle;
                                    const statusClass =
                                      task.status === "done"
                                        ? "text-emerald-500"
                                        : task.status === "running"
                                          ? "animate-spin text-blue-500"
                                          : task.status === "failed"
                                            ? "text-rose-500"
                                            : "text-slate-300";
                                    return (
                                      <div key={task.id} title={task.title} className="flex h-10 items-center gap-2 rounded-md px-2 text-[13px] text-slate-700 hover:bg-slate-50">
                                        <StatusIcon className={cn("h-4 w-4 shrink-0", statusClass)} />
                                        <span className="min-w-0 flex-1 truncate">{task.title}</span>
                                        <span className="shrink-0 text-[11px] text-slate-400">
                                          {{ done: "已完成", running: "进行中", pending: "待开始", failed: "失败" }[task.status]}
                                        </span>
                                      </div>
                                    );
                                  })}
                                </div>
                              ) : null}
                            </section>
                          ) : null}

                          {personalMode && sortedCollaborationAgents.length === 0 ? (
                            <div className="rounded-lg border border-dashed border-[#dfe2eb] px-4 py-8 text-center">
                              <Users className="mx-auto h-5 w-5 text-[#9ca3b8]" />
                              <p className="mt-2 text-sm font-medium text-[#292f42]">当前会话未召唤子智能体</p>
                            </div>
                          ) : null}

                          {leadAgentName ? (
                            <div className="flex items-center gap-2.5 rounded-[10px] border border-[#ebeef5] bg-[#f8f9fc] px-3 py-2.5">
                              <Bot className="h-4 w-4 shrink-0 text-[#4a5169]" />
                              <div className="min-w-0 flex-1">
                                <p className="truncate text-[13px] font-medium text-[#0f131f]">{leadAgentName}</p>
                                <p className="text-[11px] text-[#646c85]">主智能体 · {leadAgentStatus ?? "负责协调"}</p>
                              </div>
                              <span className="text-[11px] text-[#9ca3b8]">主协调</span>
                            </div>
                          ) : null}

                          {sortedCollaborationAgents.length ? (
                            <section className="shrink-0">
                              {personalMode ? (
                                <div className="flex h-8 items-center gap-1">
                                  <div className="flex h-8 min-w-0 flex-1 items-center gap-2 px-1">
                                    <span className="flex-1 text-[13px] font-medium text-[#646c85]">已召唤子智能体</span>
                                    <span className="text-xs text-[#9ca3b8]">{sortedCollaborationAgents.length}</span>
                                  </div>
                                  {currentProgressItem?.kind === "subagent" && showCurrentProgressLocator ? (
                                    <button
                                      type="button"
                                      aria-label="定位当前子智能体"
                                      title="定位当前子智能体"
                                      onClick={locateCurrentProgress}
                                      className="inline-flex h-7 shrink-0 items-center gap-1 rounded px-1.5 text-[11px] text-[#184ff2] hover:bg-[#edf5ff]"
                                    >
                                      <LocateFixed className="h-3 w-3" />
                                      定位
                                    </button>
                                  ) : null}
                                </div>
                              ) : (
                                <SummarySectionHeader
                                  title="子智能体"
                                  count={subagentItems.length}
                                  expanded={!collapsedSummarySections.subagents}
                                  onToggle={() => setCollapsedSummarySections((current) => ({ ...current, subagents: !current.subagents }))}
                                />
                              )}
                              {personalMode || !collapsedSummarySections.subagents ? (
                                <div
                                  ref={subagentListRef}
                                  className={cn("space-y-1 overflow-x-hidden", activeLayout.fallbackToPanelScroll ? "overflow-y-visible" : "overflow-y-auto")}
                                  style={activeLayout.fallbackToPanelScroll ? undefined : { maxHeight: activeLayout.rows.subagents * SUMMARY_ROW_HEIGHTS.subagents }}
                                  aria-label="协作智能体"
                                  onScroll={personalMode ? syncCurrentProgressVisibility : undefined}
                                >
                                  {sortedCollaborationAgents.map((task) => {
                                    const recordName = task.agentName ?? task.title.replace(/^子智能体：/, "");
                                    const recordFile: WorkspaceFile = {
                                      id: `subagent-record:${task.id}`,
                                      name: recordName,
                                      path: `协作 / ${recordName}`,
                                      sizeLabel: "智能体详情",
                                      subagentTask: task,
                                    };
                                    const statusClass =
                                      task.status === "running" ? "text-[#184ff2]" : task.status === "failed" ? "text-[#e52e2d]" : "text-[#9ca3b8]";
                                    return (
                                      <button
                                        key={task.id}
                                        type="button"
                                        title={`${recordName} · 点击查看调用过程`}
                                        onClick={() => openFile(recordFile)}
                                        className="flex min-h-12 w-full items-center gap-2.5 rounded-[8px] border border-transparent px-2.5 text-left text-[#292f42] transition hover:border-[#ebeef5] hover:bg-[#f8f9fc]"
                                      >
                                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[6px] bg-[#edf5ff] text-[#184ff2]">
                                          <SubAgentRailIcon className="h-3.5 w-3.5" />
                                        </span>
                                        <span className="min-w-0 flex-1">
                                          <span className="block truncate text-[13px] font-medium text-[#0f131f]">{recordName}</span>
                                          {task.agentRole ? <span className="block truncate text-[11px] text-[#9ca3b8]">{task.agentRole}</span> : null}
                                        </span>
                                        <span className={cn("shrink-0 text-[11px]", statusClass)}>
                                          {task.status === "running"
                                            ? "执行中"
                                            : task.status === "failed"
                                              ? "异常"
                                              : task.status === "pending"
                                                ? "待命"
                                                : task.durationLabel ?? "已完成"}
                                        </span>
                                        <ChevronRight className="h-3.5 w-3.5 shrink-0 text-[#9ca3b8]" />
                                      </button>
                                    );
                                  })}
                                </div>
                              ) : null}
                            </section>
                          ) : null}
                        </>
                      ) : null}
                    </section>
                  ) : null}

                  {showSessionFiles && filteredOutputs.length === 0 && (personalMode || filteredMaterials.length === 0) ? (
                    <p className="px-3 py-10 text-center text-sm text-[#9ca3b8]">
                      {normalizedSessionFileQuery ? "没有找到匹配的产物" : personalMode ? "当前会话暂无产物。" : "这次对话上传、引用或生成的文件会出现在这里。"}
                    </p>
                  ) : null}

                  {showSessionFiles && filteredOutputs.length ? (
                    <section className="shrink-0">
                      {!personalMode ? (
                        <div className="flex h-8 shrink-0 items-center gap-1">
                          <button
                            type="button"
                            aria-expanded={!collapsedSummarySections.outputs}
                            onClick={() => setCollapsedSummarySections((current) => ({ ...current, outputs: !current.outputs }))}
                            className="flex h-8 min-w-0 flex-1 items-center gap-2 rounded-md px-1 text-left hover:bg-slate-50"
                          >
                            {collapsedSummarySections.outputs ? <ChevronRight className="h-3.5 w-3.5 text-slate-400" /> : <ChevronDown className="h-3.5 w-3.5 text-slate-400" />}
                            <span className="flex-1 text-sm font-semibold text-slate-800">产物</span>
                            <span className="text-xs text-slate-400">{filteredOutputs.length}</span>
                          </button>
                        </div>
                      ) : null}
                      {!collapsedSummarySections.outputs ? (
                        <div
                          className={cn("space-y-1 overflow-x-hidden", activeLayout.fallbackToPanelScroll ? "overflow-y-visible" : "overflow-y-auto")}
                          style={activeLayout.fallbackToPanelScroll ? undefined : { maxHeight: activeLayout.rows.outputs * SUMMARY_ROW_HEIGHTS.outputs }}
                          aria-label="对话产物列表"
                        >
                          {filteredOutputs.map((file) => {
                            const timestamp = formatArtifactTimestamp(file.updatedAt);
                            const isInDraft = context?.attachments.some((item) => item.id === `workspace:${file.id}`);
                            const moreMenuKey = `output:${file.id}`;
                            const moreMenuOpen = openMoreMenuKey === moreMenuKey;
                            return (
                              <div key={file.id} className={cn("group flex h-[56px] w-full shrink-0 items-center gap-2 rounded-[8px] px-2 hover:bg-[#f5f7fc]", moreMenuOpen && "bg-[#f5f7fc]")}>
                                <AttachmentFileBadge name={file.name} format={file.format} className="h-7 w-7" iconClassName="h-4 w-4" />
                                <button
                                  type="button"
                                  title={file.name}
                                  onClick={() =>
                                    openFile({
                                      id: file.id,
                                      name: file.name,
                                      path: file.path,
                                      sizeLabel: file.size,
                                      content: file.content,
                                      format: file.format,
                                      file: file.file,
                                    })
                                  }
                                  className="flex min-w-0 flex-1 items-center text-left focus-visible:outline-none"
                                >
                                  <span className="min-w-0 flex-1">
                                    <span className="block truncate text-[13px] font-medium text-[#0f131f]">{file.name}</span>
                                    <span className="mt-0.5 block truncate text-[11px] text-[#9ca3b8]">
                                      {timestamp ? (
                                        <>
                                          <time dateTime={timestamp.dateTime} title={timestamp.fullLabel}>
                                            {timestamp.label}
                                          </time>
                                          {file.size ? ` · ${file.size}` : ""}
                                        </>
                                      ) : (
                                        file.size || file.format || "产物文件"
                                      )}
                                    </span>
                                  </span>
                                </button>
                                {isInDraft ? (
                                  <span className="inline-flex shrink-0 items-center gap-1 px-1 text-[11px] text-[#184ff2]" title="已加入当前待发送内容">
                                    <Check className="h-3.5 w-3.5" />
                                    已引用
                                  </span>
                                ) : (
                                  <button
                                    type="button"
                                    aria-label={`引用${file.name}`}
                                    title="引用到对话"
                                    onClick={() => referenceFile({ id: file.id, name: file.name, path: file.path, sizeLabel: file.size })}
                                    className={cn(
                                      "inline-flex h-7 w-7 shrink-0 items-center justify-center rounded text-[#646c85] hover:bg-white hover:text-[#184ff2]",
                                      moreMenuOpen ? "opacity-100" : "opacity-0 group-hover:opacity-100",
                                    )}
                                  >
                                    <Paperclip className="h-3.5 w-3.5" />
                                  </button>
                                )}
                                <DropdownMenu open={moreMenuOpen} onOpenChange={(isOpen) => setOpenMoreMenuKey(isOpen ? moreMenuKey : null)}>
                                  <DropdownMenuTrigger asChild>
                                    <button
                                      type="button"
                                      aria-label={`${file.name}更多操作`}
                                      title="更多"
                                      className={cn(
                                        "inline-flex h-7 w-7 shrink-0 items-center justify-center rounded text-[#646c85] hover:bg-white hover:text-[#0f131f]",
                                        moreMenuOpen ? "opacity-100" : "opacity-0 group-hover:opacity-100",
                                      )}
                                    >
                                      <MoreHorizontal className="h-4 w-4" />
                                    </button>
                                  </DropdownMenuTrigger>
                                  <DropdownMenuContent align="end" side="bottom" className="w-40">
                                    <DropdownMenuItem
                                      onSelect={() => {
                                        const content = file.content || file.name;
                                        const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
                                        const url = URL.createObjectURL(blob);
                                        const a = document.createElement("a");
                                        a.href = url;
                                        a.download = file.name;
                                        a.click();
                                        window.setTimeout(() => URL.revokeObjectURL(url), 1000);
                                      }}
                                    >
                                      <Download />
                                      下载
                                    </DropdownMenuItem>
                                    <DropdownMenuSeparator />
                                    <DropdownMenuItem variant="destructive" onSelect={() => setPendingDeleteOutput(file)}>
                                      <Trash2 />
                                      删除
                                    </DropdownMenuItem>
                                  </DropdownMenuContent>
                                </DropdownMenu>
                              </div>
                            );
                          })}
                        </div>
                      ) : null}
                    </section>
                  ) : null}

                  {!personalMode && showSessionFiles && filteredMaterials.length ? (
                    <section className="shrink-0">
                      <SummarySectionHeader
                        title="资料"
                        count={filteredMaterials.length}
                        expanded={!collapsedSummarySections.materials}
                        onToggle={() => setCollapsedSummarySections((current) => ({ ...current, materials: !current.materials }))}
                      />
                      {!collapsedSummarySections.materials ? (
                        <div
                          className={cn("overflow-x-hidden", activeLayout.fallbackToPanelScroll ? "overflow-y-visible" : "overflow-y-auto")}
                          style={activeLayout.fallbackToPanelScroll ? undefined : { maxHeight: activeLayout.rows.materials * SUMMARY_ROW_HEIGHTS.materials }}
                          aria-label="对话资料列表"
                        >
                          {filteredMaterials.map((file) => {
                            const workspaceId = file.id.startsWith("workspace:")
                              ? file.id.slice("workspace:".length)
                              : file.id.startsWith("history:workspace:")
                                ? file.id.slice("history:workspace:".length)
                                : "";
                            const workspaceFile = workspaceFiles.find((item) => item.id === workspaceId);
                            const filePath = file.path ?? workspaceFile?.path ?? "工作空间";
                            return (
                              <div key={file.id} className="group flex h-12 items-center gap-1 rounded-md px-2 hover:bg-slate-50">
                                <FileText className="h-4 w-4 shrink-0 text-slate-500" />
                                <button
                                  type="button"
                                  title={file.name}
                                  onClick={() => {
                                    openFile({ ...workspaceFile, id: file.id, name: file.name, path: filePath, sizeLabel: file.sizeLabel ?? workspaceFile?.sizeLabel ?? "", file: file.file });
                                  }}
                                  className="min-w-0 flex-1 text-left"
                                >
                                  <span className="block truncate text-[13px] text-slate-700">{file.name}</span>
                                  <span className="block truncate text-[11px] text-slate-400">{file.source === "upload" ? "上传" : `引用 · ${filePath}`}</span>
                                </button>
                                {file.source === "upload" && file.file ? (
                                  <button type="button" aria-label={`下载${file.name}`} title="下载" onClick={() => downloadAttachment(file.file!)} className="hidden shrink-0 text-slate-400 hover:text-blue-600 group-hover:block">
                                    <Download className="h-3.5 w-3.5" />
                                  </button>
                                ) : null}
                                {file.id.startsWith("history:") ? null : (
                                  <button type="button" aria-label={`移除${file.name}`} title="从本次对话移除" onClick={() => context?.removeAttachment(file.id)} className="hidden shrink-0 text-slate-400 hover:text-slate-700 group-hover:block">
                                    <X className="h-3.5 w-3.5" />
                                  </button>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      ) : null}
                    </section>
                  ) : null}
                </div>
              ) : (
                <div className="flex h-full min-h-48 flex-col px-5 text-center">
                  <p className="my-auto text-sm text-[#9ca3b8]">{showExecution ? "当前会话未召唤子智能体。" : "当前会话暂无产物。"}</p>
                </div>
              )}
            </div>
          ) : null}

          {/* 资料库（Workspace）视图 */}
          {catalog?.activeSpace ? (
            <div className={cn("flex min-h-0 flex-1 flex-col", effectiveView !== "workspace" && "hidden")}>
              <SkillFilesTab
                key={`${catalog.activeSpace.id}-${catalog.rootEpoch}`}
                ref={filesRef}
                files={catalog.activeSpace.files}
                canEdit
                fill
                workspaceLayout
                workspaceRootLabel={catalog.activeSpace.name}
                protectSkillMarkdown={false}
                quoteOnly
                embedTabs
                onTabsChange={handleWorkspaceTabsChange}
                onFilesChange={(files) => catalog.updateFiles(catalog.activeSpace!.id, files)}
                onQuoteFile={(quote) => {
                  referenceFile({ id: quote.path, name: quote.name, path: quote.path, sizeLabel: "" });
                  return undefined;
                }}
                onLeaveWorkspace={() => {
                  router.push(pathname.startsWith("/claw-client") ? "/claw-client?tab=workspace" : "/my-claw/files");
                }}
              />
            </div>
          ) : effectiveView === "workspace" ? (
            <div className="flex min-h-0 flex-1 items-center justify-center px-4 text-center text-sm text-[#9ca3b8]">
              资料库加载中…
            </div>
          ) : null}

          {/* 文件 / 子智能体详情预览视图 */}
          {effectiveView === "file" ? (
            activeFile?.subagentTask ? (
              <SubagentRecordPreview task={activeFile.subagentTask} onOpenFile={openFileFromRequest} />
            ) : activeFile ? (
              <FilePreview file={activeFile} onQuoteFile={referenceFile} />
            ) : (
              <div className="flex flex-1 items-center justify-center text-xs text-[#9ca3b8]">选择文件以打开预览</div>
            )
          ) : null}
        </div>
      </aside>

      <Dialog open={Boolean(pendingDeleteOutput)} onOpenChange={(isOpen) => { if (!isOpen) setPendingDeleteOutput(null); }}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>删除产物</DialogTitle>
            <DialogDescription>删除「{pendingDeleteOutput?.name}」后，该文件会从本次会话产物和工作空间中同时移除，且无法在此恢复。</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <button type="button" onClick={() => setPendingDeleteOutput(null)} className="h-9 rounded-md border border-slate-200 px-3 text-sm text-slate-700 hover:bg-slate-50">
              取消
            </button>
            <button type="button" onClick={confirmDeleteOutput} className="h-9 rounded-md bg-red-600 px-3 text-sm font-medium text-white hover:bg-red-700">
              确认删除
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
