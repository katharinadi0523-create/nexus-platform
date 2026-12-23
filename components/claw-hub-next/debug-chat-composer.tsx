"use client";

import { useEffect, useMemo, useRef, useState, type DragEvent, type ReactNode } from "react";
import { flushSync } from "react-dom";
import {
  ArrowUp,
  AlertTriangle,
  BookOpen,
  Check,
  ChevronDown,
  FileText,
  FolderOpen,
  Hammer,
  Info,
  Mic,
  Plus,
  Search,
  Square,
  Upload,
  X,
} from "lucide-react";
import { ModelSelector } from "@/components/agent-editor/ModelSelector";
import {
  detectSkillSlashCommand,
  filterConfiguredSkills,
  SkillSlashPicker,
  type ConfiguredSkillOption,
} from "@/components/claw-hub-next/skill-slash-picker";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Textarea } from "@/components/ui/textarea";
import type { ClawDetailData } from "@/lib/mock/claw-hub-next";
import { usePersonalChatContext } from "@/components/claw-client/personal-chat-context";
import { useChatModelPreference } from "@/components/my-claw/chat/use-chat-model-preference";
import { openPersonalModelSettings, usePersonalModelConnections } from "@/components/claw-client/personal-model-demo-store";
import { cn } from "@/lib/utils";
import {
  AttachmentFileBadge,
  getAttachmentFileVisual,
} from "@/components/claw-client/conversation-events";
import { PRESET_MODEL_IDS } from "@/lib/model-schemas";
import { getImageInputCapability } from "@/components/claw-client/model-image-capabilities";
import { detectMention, filterMentions, MentionMenu, type MentionItem } from "@/components/claw-client/work/mention-menu";

export type ModelErrorDemoState = "unavailable" | "retired";

type DebugChatComposerProps = {
  detail: ClawDetailData;
  value: string;
  onChange: (value: string) => void;
  onSend: () => void;
  /** Optional controls after the add menu (e.g. agent dropdown). */
  footerLeadingExtra?: ReactNode;
  /** The personal conversation whose model selection should be restored. */
  modelScopeKey?: string;
  /** Enables personal-only model, upload, skill, and workspace controls. */
  personalMode?: boolean;
  onOpenWorkspace?: () => void;
  isBusy?: boolean;
  onInterrupt?: () => void;
  queueHint?: string;
  modelErrorDemo?: ModelErrorDemoState;
  modelPickerOpen?: boolean;
  onModelPickerOpenChange?: (open: boolean) => void;
  skillEditReferences?: string[];
  /** 输入 @ 时可以点名的 Agent；不传就没有这个功能。 */
  mentions?: MentionItem[];
  placeholder?: string;
};

type ComposerAttachment = {
  id: string;
  name: string;
  source: "upload" | "workspace";
  path?: string;
  sizeLabel?: string;
  file?: File;
};

type FlatWorkspaceFile = {
  id: string;
  name: string;
  path: string;
  sizeLabel: string;
  updatedAt?: string;
};

const DEMO_ORIGINAL_MODEL_ID = "Qwen3-8B";
const DEMO_UNAVAILABLE_MODEL_IDS = [DEMO_ORIGINAL_MODEL_ID] as const;
const DEMO_RETIRED_MODEL_OPTIONS = PRESET_MODEL_IDS.filter(
  (modelId) => modelId !== DEMO_ORIGINAL_MODEL_ID && modelId !== "NeoRoleplay-7B-Instruct"
);
const PERSONAL_VISIBLE_MODEL_OPTIONS = PRESET_MODEL_IDS
  .filter((modelId) => modelId !== "NeoRoleplay-7B-Instruct" && modelId !== "qwen3.8-max")
  .map((modelId) => modelId === "Qwen3-8B" ? "qwen3.8-max" : modelId);

function formatFileSize(size: number) {
  if (size < 1024 * 1024) return `${Math.max(1, Math.round(size / 1024))} KB`;
  return `${(size / (1024 * 1024)).toFixed(1)} MB`;
}

function ComposerAttachmentCard({
  item,
  onPreview,
  onRemove,
}: {
  item: ComposerAttachment;
  onPreview?: () => void;
  onRemove: () => void;
}) {
  const visual = getAttachmentFileVisual(item.name);
  const isImage = Boolean(item.file?.type.startsWith("image/") || visual.isImage);
  const [thumbUrl, setThumbUrl] = useState("");

  useEffect(() => {
    if (!isImage || !item.file) return;
    const url = URL.createObjectURL(item.file);
    const frame = window.requestAnimationFrame(() => setThumbUrl(url));
    return () => {
      window.cancelAnimationFrame(frame);
      URL.revokeObjectURL(url);
    };
  }, [isImage, item.file]);

  if (isImage && thumbUrl) {
    return (
      <div className="relative h-[52px] w-[52px] shrink-0">
        <button
          type="button"
          onClick={onPreview}
          title={item.path ? `${item.path} · 点击预览` : `${item.name} · 点击预览`}
          className="h-full w-full overflow-hidden rounded-[8px] border border-[#ebeef5] bg-white transition hover:opacity-90"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={thumbUrl} alt={item.name} className="h-full w-full object-cover" />
        </button>
        <button
          type="button"
          aria-label={`移除${item.name}`}
          onClick={(event) => {
            event.stopPropagation();
            onRemove();
          }}
          className="absolute -right-1.5 -top-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-[#646c85] text-white shadow-sm transition hover:bg-[#0f131f]"
        >
          <X className="h-2.5 w-2.5" strokeWidth={2.5} />
        </button>
      </div>
    );
  }

  return (
    <div className="relative shrink-0">
      <button
        type="button"
        onClick={onPreview}
        title={item.path ? `${item.path} · 点击预览` : `${item.name} · 点击预览`}
        className="flex h-[52px] items-center gap-2 rounded-[8px] bg-gradient-to-r from-[#edf6fe] via-[#f0f3fe] to-[#f5f0fe] px-3 py-2 text-left transition hover:brightness-[0.98]"
      >
        <AttachmentFileBadge name={item.name} className="h-6 w-6" />
        <span className="min-w-0">
          <span className="block max-w-[150px] truncate text-[12px] font-medium leading-[18px] text-[#0f172a]">
            {item.name}
          </span>
          <span className="block truncate text-[11px] leading-[16px] text-[#7f8c9f]">
            {item.sizeLabel || (item.source === "workspace" ? "工作空间" : visual.label)}
          </span>
        </span>
      </button>
      <button
        type="button"
        aria-label={`移除${item.name}`}
        onClick={(event) => {
          event.stopPropagation();
          onRemove();
        }}
        className="absolute -right-1.5 -top-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-[#646c85] text-white shadow-sm transition hover:bg-[#0f131f]"
      >
        <X className="h-2.5 w-2.5" strokeWidth={2.5} />
      </button>
    </div>
  );
}

export function DebugChatComposer({
  detail,
  value,
  onChange,
  onSend,
  footerLeadingExtra,
  modelScopeKey = "new",
  personalMode = false,
  onOpenWorkspace,
  isBusy = false,
  onInterrupt,
  queueHint,
  modelErrorDemo,
  modelPickerOpen,
  onModelPickerOpenChange,
  skillEditReferences = [],
  mentions,
  placeholder,
}: DebugChatComposerProps) {
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [addMenuOpen, setAddMenuOpen] = useState(false);
  const [skillMenuOpen, setSkillMenuOpen] = useState(false);
  const [skillQuery, setSkillQuery] = useState("");
  const [selectedSkill, setSelectedSkill] = useState("");
  const [attachments, setAttachments] = useState<ComposerAttachment[]>([]);
  const [isDropTarget, setIsDropTarget] = useState(false);
  const [slashPicker, setSlashPicker] = useState<{ query: string; startIndex: number } | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [mention, setMention] = useState<{ start: number; query: string } | null>(null);
  const [demoModelReplaced, setDemoModelReplaced] = useState(false);
  const personalChat = usePersonalChatContext();
  const { model, params, ready, selectModel, updateParams } =
    useChatModelPreference(modelScopeKey);
  const personalModelConnections = usePersonalModelConnections();
  const personalModelOptions = personalModelConnections.flatMap((connection) => connection.models.filter((item) => item.type === "chat").map((item) => ({ id: item.id, name: item.name, providerName: connection.providerName, providerId: connection.providerId, modelId: item.modelId, imageInput: item.imageInput, enabled: item.enabled, type: item.type })));
  const displayedModel = modelErrorDemo && !demoModelReplaced
    ? DEMO_ORIGINAL_MODEL_ID
    : model;
  const handleModelChange = (nextModel: string) => {
    setDemoModelReplaced(true);
    selectModel(nextModel);
  };
  // This Demo has no runtime token-usage feed yet; use an illustrative value for existing sessions.
  const contextLimitTokens = 176_000;
  const contextUsedTokens = modelScopeKey === "new" || modelErrorDemo ? 0 : 116_000;
  const contextUsagePercent = Math.round((contextUsedTokens / contextLimitTokens) * 1000) / 10;
  const contextUsageLabel = `已使用上下文 ${contextUsagePercent}% · ${(contextUsedTokens / 1000).toFixed(1)}K / ${(contextLimitTokens / 1000).toFixed(1)}K`;

  const configuredSkills = useMemo<ConfiguredSkillOption[]>(() => {
    const scopes = ["platform", "tenant", "claw"] as const;
    return scopes.flatMap((scope) =>
      detail.capabilityConfig.skills[scope]
        .filter((skill) => skill.enabled)
        .map((skill) => ({ ...skill, scope }))
    );
  }, [detail.capabilityConfig.skills]);
  const filteredSlashSkills = slashPicker
    ? filterConfiguredSkills(configuredSkills, slashPicker.query)
    : [];
  const filteredMenuSkills = filterConfiguredSkills(configuredSkills, skillQuery);
  const visibleAttachments = personalMode
    ? personalChat?.attachments ?? []
    : attachments;
  const selectedPersonalModel = personalModelOptions.find((item) => item.id === displayedModel);
  const selectedImageCapability = getImageInputCapability(selectedPersonalModel?.providerId, selectedPersonalModel?.modelId ?? displayedModel);
  const hasImageAttachment = visibleAttachments.some((item) => item.file?.type.startsWith("image/") || /\.(png|jpe?g|gif|webp|bmp|heic|tiff?)$/i.test(item.name));
  const mentionItems = mention && mentions ? filterMentions(mentions, mention.query) : [];
  function syncSlashPicker(text: string, cursor: number) {
    setSlashPicker(detectSkillSlashCommand(text, cursor));
    setMention(mentions ? detectMention(text, cursor, mentions) : null);
    setActiveIndex(0);
  }

  function pickMention(item: MentionItem) {
    if (!mention) return;
    const next = `${value.slice(0, mention.start)}@${item.label} ${value.slice(mention.start + 1 + mention.query.length)}`;
    const cursor = mention.start + item.label.length + 2;
    // 同步渲染后马上放好光标，等下一帧的话，接着打的字会落到句尾
    flushSync(() => {
      onChange(next);
      setMention(null);
    });
    textareaRef.current?.focus();
    textareaRef.current?.setSelectionRange(cursor, cursor);
  }

  function selectSkill(skill: ConfiguredSkillOption, fromSlash: boolean) {
    setSelectedSkill(skill.name);
    setAddMenuOpen(false);
    setSkillMenuOpen(false);

    if (fromSlash && slashPicker) {
      const cursor = textareaRef.current?.selectionStart ?? value.length;
      const insertion = `/${skill.name} `;
      const nextValue = `${value.slice(0, slashPicker.startIndex)}${insertion}${value.slice(cursor)}`;
      const nextCursor = slashPicker.startIndex + insertion.length;
      flushSync(() => onChange(nextValue));
      textareaRef.current?.focus();
      textareaRef.current?.setSelectionRange(nextCursor, nextCursor);
    }

    setSlashPicker(null);
  }

  function addAttachments(items: ComposerAttachment[]) {
    if (personalMode && personalChat) {
      personalChat.addAttachments(items);
      return;
    }
    setAttachments((current) => {
      const currentIds = new Set(current.map((item) => item.id));
      return [...current, ...items.filter((item) => !currentIds.has(item.id))];
    });
  }

  function handleUpload(files: FileList | null) {
    if (!files?.length) return;
    addAttachments(
      Array.from(files).map((file) => ({
        id: `upload:${file.name}:${file.size}:${file.lastModified}`,
        name: file.name,
        source: "upload",
        sizeLabel: formatFileSize(file.size),
        file,
      }))
    );
    if (fileInputRef.current) fileInputRef.current.value = "";
    setAddMenuOpen(false);
  }

  function referenceWorkspaceFile(file: FlatWorkspaceFile) {
    personalChat?.addAttachments([{
      id: `workspace:${file.id}`,
      name: file.name,
      source: "workspace",
      path: file.path,
      sizeLabel: file.sizeLabel,
    }]);
  }

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setIsDropTarget(false);
    const workspacePayload = event.dataTransfer.getData("application/x-claw-workspace-file");
    if (workspacePayload) {
      try {
        const file = JSON.parse(workspacePayload) as FlatWorkspaceFile;
        referenceWorkspaceFile(file);
      } catch {
        // Ignore malformed drag payloads and keep the composer usable.
      }
      return;
    }
    handleUpload(event.dataTransfer.files);
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (event.nativeEvent.isComposing) return;
    if (mention && mentionItems.length > 0) {
      if (event.key === "ArrowDown" || event.key === "ArrowUp") {
        event.preventDefault();
        const step = event.key === "ArrowDown" ? 1 : -1;
        setActiveIndex((current) => Math.min(Math.max(current + step, 0), mentionItems.length - 1));
        return;
      }
      if (event.key === "Enter" || event.key === "Tab") {
        event.preventDefault();
        pickMention(mentionItems[activeIndex] ?? mentionItems[0]);
        return;
      }
    }
    if (mention && event.key === "Escape") {
      event.preventDefault();
      setMention(null);
      return;
    }
    if (slashPicker && filteredSlashSkills.length > 0) {
      if (event.key === "ArrowDown") {
        event.preventDefault();
        setActiveIndex((current) => Math.min(current + 1, filteredSlashSkills.length - 1));
        return;
      }
      if (event.key === "ArrowUp") {
        event.preventDefault();
        setActiveIndex((current) => Math.max(current - 1, 0));
        return;
      }
      if (event.key === "Enter" || event.key === "Tab") {
        event.preventDefault();
        selectSkill(filteredSlashSkills[activeIndex]!, true);
        return;
      }
      if (event.key === "Escape") {
        event.preventDefault();
        setSlashPicker(null);
        return;
      }
    }

    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      if (value.trim() || visibleAttachments.length > 0) handleSend();
    }
  }

  function handleSend() {
    if (!value.trim() && visibleAttachments.length === 0) return;
    onSend();
    setAttachments([]);
    personalChat?.clearAttachments();
    setSelectedSkill("");
  }

  return (
    <div
        className={cn(
          "relative rounded-[16px] border bg-white px-4 pb-3 pt-3.5 transition-colors focus-within:border-[#184ff2]/50",
          personalMode
            ? "shadow-[0_6px_24px_rgba(15,19,31,0.05)]"
            : "shadow-[0_1px_2px_rgba(15,23,42,0.04)]",
          isDropTarget ? "border-[#184ff2] bg-blue-50/40" : "border-[#dfe2eb]"
        )}
        onDragEnter={personalMode ? (event) => {
          event.preventDefault();
          setIsDropTarget(true);
        } : undefined}
        onDragOver={personalMode ? (event) => event.preventDefault() : undefined}
        onDragLeave={personalMode ? (event) => {
          if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
            setIsDropTarget(false);
          }
        } : undefined}
        onDrop={personalMode ? handleDrop : undefined}
      >
      {slashPicker ? (
        <div className="absolute bottom-full left-0 right-0 z-30 mb-2">
          <SkillSlashPicker
            skills={configuredSkills}
            query={slashPicker.query}
            activeIndex={activeIndex}
            onActiveIndexChange={setActiveIndex}
            onSelect={(skill) => selectSkill(skill, true)}
          />
        </div>
      ) : null}

      {mention ? (
        <div className="absolute bottom-full left-0 z-30 mb-2">
          <MentionMenu items={mentionItems} activeIndex={activeIndex} onActiveIndexChange={setActiveIndex} onPick={pickMention} />
        </div>
      ) : null}

      {personalMode ? (
        <input
          ref={fileInputRef}
          type="file"
          multiple
          className="hidden"
          onChange={(event) => handleUpload(event.currentTarget.files)}
        />
      ) : null}

      {personalMode && visibleAttachments.length > 0 ? (
        <div className="mb-3 flex flex-wrap gap-2.5 pt-1">
          {visibleAttachments.map((item) => (
            <ComposerAttachmentCard
              key={item.id}
              item={item}
              onPreview={() =>
                personalChat?.openFileInSidebar?.({
                  id: item.id,
                  name: item.name,
                  path: item.path,
                  size: item.sizeLabel,
                  file: item.file,
                })
              }
              onRemove={() => personalChat?.removeAttachment(item.id)}
            />
          ))}
        </div>
      ) : null}

      {personalMode && hasImageAttachment && selectedImageCapability !== "supported" ? (
        <div role="status" className="mb-3 flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs leading-5 text-amber-900">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
          <span>{selectedPersonalModel?.imageInput ? "已开启图片输入，但平台未确认该模型支持图片理解，实际识别效果取决于模型服务。" : selectedPersonalModel ? "当前模型未开启图片输入，图片不会发送给模型。可在模型管理的高级设置中开启。" : "当前模型尚未确认支持图片理解，图片可能无法识别。可以更换为标有「图片理解」的模型。"}</span>
        </div>
      ) : null}

      {personalMode && selectedSkill ? (
        <div className="mb-2 flex">
          <span className="inline-flex items-center gap-1.5 rounded-md border border-blue-100 bg-blue-50 px-2.5 py-1 text-xs font-medium text-blue-700">
            <BookOpen className="h-3.5 w-3.5" />
            技能 · {selectedSkill}
            <button type="button" aria-label="取消选择技能" onClick={() => setSelectedSkill("")} className="text-slate-400 hover:text-slate-700">
              <X className="h-3 w-3" />
            </button>
          </span>
        </div>
      ) : null}

      {personalMode && skillEditReferences.length > 0 ? (
        <div className="mb-2 flex flex-wrap gap-2" aria-label="Skill 编辑引用">
          {skillEditReferences.map((reference, index) => (
            <span key={`${reference}-${index}`} className="inline-flex max-w-full items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1.5 text-sm font-medium text-slate-800">
              <Hammer className="size-4 shrink-0 text-slate-700" />
              <span className="truncate">{reference}</span>
            </span>
          ))}
        </div>
      ) : null}

      <div className="relative">
        {queueHint ? <p className="mb-1 text-[11px] leading-4 text-slate-400">{queueHint}</p> : null}
        {isDropTarget ? (
          <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center rounded-md border border-dashed border-blue-400 bg-blue-50/80 text-sm font-medium text-blue-700">
            松开以添加文件或引用工作空间文件
          </div>
        ) : null}
        <Textarea
          ref={textareaRef}
          value={value}
          onChange={(event) => {
            onChange(event.target.value);
            syncSlashPicker(event.target.value, event.target.selectionStart ?? event.target.value.length);
          }}
          onClick={(event) => syncSlashPicker(event.currentTarget.value, event.currentTarget.selectionStart ?? event.currentTarget.value.length)}
          onKeyDown={handleKeyDown}
          onBlur={() => setMention(null)}
          placeholder={placeholder ?? (personalMode ? "请输入你的需求~" : "有问题，尽管提。输入 / 可选择技能")}
          className="min-h-[68px] resize-none border-0 bg-transparent px-0 py-0 text-[14px] leading-6 text-[#0f131f] shadow-none placeholder:text-[#9ca3b8] focus-visible:ring-0"
        />
      </div>

      <div className="mt-2 flex flex-wrap items-center gap-2">
        {personalMode ? (
          <Popover open={addMenuOpen} onOpenChange={setAddMenuOpen}>
            <PopoverTrigger asChild>
              <button
                type="button"
                aria-label="添加文件或技能"
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#dfe2eb] bg-white text-[#292f42] transition hover:bg-[#f5f7fc]"
              >
                <Plus className="h-4 w-4" />
              </button>
            </PopoverTrigger>
            <PopoverContent side="top" align="start" sideOffset={8} className="w-[340px] p-2">
              <button type="button" onClick={() => fileInputRef.current?.click()} className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-left text-sm text-slate-700 hover:bg-slate-50">
                <Upload className="h-4 w-4 text-blue-600" />上传文件
              </button>
              <button
                type="button"
                title="打开右侧工作空间，选择或拖拽文件到输入框"
                onClick={() => {
                  setAddMenuOpen(false);
                  onOpenWorkspace?.();
                }}
                className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-left text-sm text-slate-700 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400"
              >
                <FolderOpen className="h-4 w-4 text-blue-600" />
                <span className="flex-1">从工作空间引用</span>
              </button>
              <div className="my-1 border-t border-slate-100" />
              <div className="px-3 pb-2 pt-2 text-xs font-medium text-slate-600">技能</div>
              <label className="mx-2 flex h-9 items-center gap-2 rounded-md border border-slate-200 px-2.5 focus-within:border-blue-400 focus-within:ring-2 focus-within:ring-blue-100">
                <Search className="h-4 w-4 shrink-0 text-slate-400" />
                <input value={skillQuery} onChange={(event) => setSkillQuery(event.target.value)} placeholder="搜索技能名称" className="min-w-0 flex-1 bg-transparent text-xs outline-none placeholder:text-slate-400" />
                {skillQuery ? <button type="button" aria-label="清除搜索" onClick={() => setSkillQuery("")} className="text-slate-400 hover:text-slate-700"><X className="h-3.5 w-3.5" /></button> : null}
              </label>
              <TooltipProvider delayDuration={150}>
                <div className="mt-1 max-h-56 overflow-y-auto p-1">
                  {filteredMenuSkills.length > 0 ? filteredMenuSkills.map((skill) => (
                    <div key={`${skill.scope}:${skill.id}`} className="flex items-center gap-2 rounded-md pr-1 hover:bg-slate-50">
                      <button type="button" onClick={() => selectSkill(skill, false)} className="flex min-w-0 flex-1 items-center gap-2 rounded-md px-2.5 py-2 text-left text-sm text-slate-700">
                        <span className="min-w-0 flex-1 truncate">{skill.name}</span>
                        <span className="shrink-0 text-[10px] text-slate-400">{skill.scope === "claw" ? "个人" : skill.scope === "tenant" ? "组织" : "平台"}</span>
                        {selectedSkill === skill.name ? <Check className="h-3.5 w-3.5 text-blue-600" /> : null}
                      </button>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <button type="button" aria-label={`查看${skill.name}说明`} className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded text-slate-400 hover:bg-white hover:text-blue-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400">
                            <Info className="h-3.5 w-3.5" />
                          </button>
                        </TooltipTrigger>
                        <TooltipContent side="right" sideOffset={8} className="max-w-[280px] whitespace-normal text-xs leading-5">
                          {skill.description?.trim() || "暂无技能说明"}
                        </TooltipContent>
                      </Tooltip>
                    </div>
                  )) : <p className="px-3 py-7 text-center text-xs text-slate-400">{configuredSkills.length ? "没有匹配的技能" : "暂无可用技能"}</p>}
                </div>
              </TooltipProvider>
            </PopoverContent>
          </Popover>
        ) : (
          <Popover open={skillMenuOpen} onOpenChange={setSkillMenuOpen}>
            <PopoverTrigger asChild>
              <button type="button" className="inline-flex h-9 max-w-[260px] items-center gap-2 rounded-full border border-slate-300 bg-white px-3.5 text-sm font-medium text-slate-700 hover:bg-slate-50">
                <BookOpen className="h-4 w-4" />
                <span className="truncate">{selectedSkill ? `技能 · ${selectedSkill}` : "技能"}</span>
                <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
              </button>
            </PopoverTrigger>
            <PopoverContent side="top" align="start" sideOffset={8} className="w-[420px] border-0 bg-transparent p-0 shadow-none">
              <SkillSlashPicker skills={configuredSkills} query="" activeIndex={0} onActiveIndexChange={() => undefined} onSelect={(skill) => selectSkill(skill, false)} />
            </PopoverContent>
          </Popover>
        )}

        {footerLeadingExtra}

        <div className="ml-auto flex min-w-0 flex-wrap items-center justify-end gap-1.5">
          {personalMode ? (
            <>
              <TooltipProvider delayDuration={150}>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <button
                      type="button"
                      aria-label={`当前会话上下文用量：${contextUsageLabel}`}
                      className="inline-flex h-9 w-7 shrink-0 items-center justify-center bg-transparent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400"
                    >
                      <svg aria-hidden="true" viewBox="0 0 20 20" className="h-[18px] w-[18px]">
                        <circle cx="10" cy="10" r="7.5" fill="none" stroke="#e2e8f0" strokeWidth="2.5" />
                        <circle
                          cx="10"
                          cy="10"
                          r="7.5"
                          fill="none"
                          stroke="#94a3b8"
                          strokeWidth="2.5"
                          strokeLinecap="round"
                          strokeDasharray={`${(2 * Math.PI * 7.5 * contextUsagePercent) / 100} ${2 * Math.PI * 7.5}`}
                          transform="rotate(-90 10 10)"
                        />
                      </svg>
                    </button>
                  </TooltipTrigger>
                  <TooltipContent side="top" sideOffset={8} className="rounded-md border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700 shadow-md">
                    {contextUsageLabel}
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
              <ModelSelector
                open={modelPickerOpen}
                onOpenChange={onModelPickerOpenChange}
                selectedModel={displayedModel}
                modelParams={params}
                onModelChange={handleModelChange}
                onParamsChange={updateParams}
                unavailableModelIds={modelErrorDemo === "unavailable" ? DEMO_UNAVAILABLE_MODEL_IDS : undefined}
                presetModelOptions={modelErrorDemo === "retired" ? DEMO_RETIRED_MODEL_OPTIONS : PERSONAL_VISIBLE_MODEL_OPTIONS}
                presetOnly
                hideMultimodalModels
                personalModelOptions={personalModelOptions}
                onAddPersonalModel={() => openPersonalModelSettings("add", "chat")}
                onManagePersonalModels={() => openPersonalModelSettings("list", "chat")}
                separateParamsPopover
                hiddenParamKeys={["context_turns", "sp_anti_leak"]}
                triggerClassName="h-8 max-w-[230px] rounded-full border-0 bg-transparent px-2.5 text-[12px] text-[#292f42] hover:bg-[rgba(15,19,31,0.04)]"
              />
            </>
          ) : null}

          {!personalMode ? <button type="button" title="上传附件" className="flex h-9 w-9 items-center justify-center rounded-md text-slate-600 hover:bg-slate-50"><FileText className="h-4 w-4" /></button> : null}
          <button
            type="button"
            title="语音输入"
            className={cn(
              "flex items-center justify-center transition",
              personalMode
                ? "h-8 w-8 rounded-full text-[#4a5169] hover:bg-[#f5f7fc]"
                : "h-9 w-9 rounded-md text-slate-600 hover:bg-slate-50"
            )}
          >
            <Mic className="h-4 w-4" />
          </button>
          {!personalMode ? <span className="mx-1 h-6 w-px bg-slate-200" /> : null}
          {isBusy ? (
            <button
              type="button"
              onClick={onInterrupt}
              aria-label="中断当前响应"
              title="中断当前响应"
              className={cn(
                "flex items-center justify-center bg-[#184ff2] text-white transition hover:bg-[#1443cf]",
                personalMode ? "h-8 w-8 rounded-full" : "h-9 w-9 rounded-md"
              )}
            >
              <Square className="h-3.5 w-3.5 fill-current" />
            </button>
          ) : (
            <button
              type="button"
              onClick={personalMode ? handleSend : onSend}
              disabled={personalMode ? ((!value.trim() && visibleAttachments.length === 0) || !ready) : !value.trim()}
              aria-label="发送"
              className={cn(
                "flex items-center justify-center text-white transition",
                personalMode
                  ? cn(
                      "h-8 w-8 rounded-full",
                      (value.trim() || visibleAttachments.length > 0) && ready
                        ? "bg-[#184ff2] hover:bg-[#1443cf]"
                        : "bg-[#c3c7d4] cursor-not-allowed"
                    )
                  : cn(
                      "h-9 w-9 rounded-md",
                      value.trim() ? "bg-blue-600 hover:bg-blue-700" : "bg-slate-300"
                    )
              )}
            >
              <ArrowUp className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
