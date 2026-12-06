"use client";

import { useEffect, useState } from "react";
import {
  Check,
  ChevronDown,
  ChevronsUp,
  CornerUpRight,
  Pencil,
  RotateCcw,
  Sparkles,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { ComposerWithAgents } from "@/components/my-claw/chat/composer-with-agents";
import { UserMessageEvent } from "@/components/claw-client/conversation-events";
import { PersonalConversationShell } from "@/components/claw-client/personal-conversation-shell";
import { usePersonalChatContext } from "@/components/claw-client/personal-chat-context";
import { getPersonalClawDetail } from "@/lib/mock/my-claw/personal-claw";
import type { MyClawSessionListItem } from "@/lib/mock/my-claw/types";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

type QueueItem = { id: string; text: string };

type QueueDemoState = {
  currentTask: string | null;
  queue: QueueItem[];
  paused: boolean;
  interruptedTask: string | null;
  guidance: string[];
  completed: string[];
};

const STORAGE_KEY = "claw-client:queue-steer-demo:v1";

function createInitialState(): QueueDemoState {
  return {
    currentTask: "输出对我们产品的发展建议",
    queue: [
      { id: "queue-demo-1", text: "分点罗列" },
      { id: "queue-demo-2", text: "做成 HTML 演示" },
    ],
    paused: false,
    interruptedTask: null,
    guidance: [],
    completed: [],
  };
}

function readSavedState(): QueueDemoState {
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialState();
    const parsed = JSON.parse(raw) as Partial<QueueDemoState>;
    if (!Array.isArray(parsed.queue) || typeof parsed.paused !== "boolean") {
      return createInitialState();
    }
    return {
      ...createInitialState(),
      ...parsed,
      queue: parsed.queue.filter(
        (item): item is QueueItem => Boolean(item && typeof item.id === "string" && typeof item.text === "string"),
      ),
      guidance: Array.isArray(parsed.guidance) ? parsed.guidance : [],
      completed: Array.isArray(parsed.completed) ? parsed.completed : [],
    };
  } catch {
    return createInitialState();
  }
}

function newQueueItem(text: string): QueueItem {
  return { id: `queue-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, text };
}

function QueueDemoComposer({
  draft,
  onDraftChange,
  onSend,
  isBusy,
  onInterrupt,
}: {
  draft: string;
  onDraftChange: (v: string) => void;
  onSend: (attachmentSummary: string) => void;
  isBusy: boolean;
  onInterrupt: () => void;
}) {
  const detail = getPersonalClawDetail();
  const chat = usePersonalChatContext();
  const attachments = chat?.attachments ?? [];
  return (
    <ComposerWithAgents
      detail={detail}
      value={draft}
      onChange={onDraftChange}
      onSend={() => {
        const attachmentText = attachments.length > 0 ? `附件：${attachments.map((a) => a.name).join("、")}` : "";
        onSend(attachmentText);
      }}
      modelScopeKey="queue-demo"
      personalMode
      onOpenWorkspace={() => chat?.openWorkspaceInSidebar?.()}
      isBusy={isBusy}
      onInterrupt={onInterrupt}
    />
  );
}

export function QueueDemoSessionPanel({ session }: { session: MyClawSessionListItem }) {
  const [demo, setDemo] = useState<QueueDemoState>(createInitialState);
  const [hydrated, setHydrated] = useState(false);
  const [draft, setDraft] = useState("");
  const [expanded, setExpanded] = useState(true);
  const [dialog, setDialog] = useState<"edit" | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingText, setEditingText] = useState("");
  const isBusy = Boolean(demo.currentTask) && !demo.paused;

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDemo(readSavedState());
      setHydrated(true);
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (hydrated) window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(demo));
  }, [demo, hydrated]);

  function queueMessage(text: string) {
    const item = newQueueItem(text);
    setDemo((current) => ({
      ...current,
      queue: [...current.queue, item],
    }));
    setDraft("");
    toast.success("消息已加入队列");
  }

  function handleSend(attachmentText: string) {
    const text = [draft.trim(), attachmentText].filter(Boolean).join("\n");
    if (!text) return;
    if (isBusy) {
      queueMessage(text);
      return;
    }
    setDemo((current) => ({
      ...current,
      currentTask: text,
      paused: false,
      interruptedTask: null,
      guidance: [],
    }));
    setDraft("");
    toast.success(demo.paused ? "新消息已开始处理，原队列将在其后执行" : "演示任务已开始");
  }

  function completeCurrentTask() {
    setDemo((current) => {
      if (!current.currentTask) return current;
      const [next, ...remaining] = current.queue;
      return {
        ...current,
        currentTask: next?.text ?? null,
        queue: remaining,
        interruptedTask: null,
        guidance: [],
        completed: [...current.completed, current.currentTask],
      };
    });
  }

  function interruptCurrentTask() {
    setDemo((current) => ({
      ...current,
      currentTask: null,
      paused: current.queue.length > 0,
      interruptedTask: current.currentTask,
      guidance: [],
    }));
    toast("当前响应已中断；待处理消息已暂停");
  }

  function resumeQueue() {
    setDemo((current) => {
      if (current.interruptedTask) {
        return {
          ...current,
          currentTask: current.interruptedTask,
          paused: false,
          interruptedTask: null,
          guidance: [],
        };
      }
      const [next, ...remaining] = current.queue;
      return {
        ...current,
        currentTask: next?.text ?? null,
        queue: remaining,
        paused: false,
        interruptedTask: null,
        guidance: [],
      };
    });
  }

  function guideWith(item: QueueItem) {
    const canResumeInterruptedTask = demo.paused && Boolean(demo.interruptedTask);
    if (!isBusy && !canResumeInterruptedTask) return;
    setDemo((current) => ({
      ...current,
      currentTask: current.currentTask ?? (canResumeInterruptedTask ? current.interruptedTask : null),
      paused: false,
      interruptedTask: canResumeInterruptedTask ? null : current.interruptedTask,
      queue: current.queue.filter((queueItem) => queueItem.id !== item.id),
      guidance: [...current.guidance, item.text],
    }));
    toast.success(canResumeInterruptedTask ? "已加入引导，正在继续当前会话" : "已将这条消息作为引导发送给当前任务");
  }

  function pinToTop(itemId: string) {
    setDemo((current) => {
      const queue = [...current.queue];
      const index = queue.findIndex((item) => item.id === itemId);
      if (index <= 0) return current;
      const [item] = queue.splice(index, 1);
      queue.unshift(item!);
      return { ...current, queue };
    });
    if (demo.queue[0]?.id !== itemId) toast.success("消息已置顶到队首");
  }

  function openEdit(item: QueueItem) {
    setEditingId(item.id);
    setEditingText(item.text);
    setDialog("edit");
  }

  function saveEdit() {
    const text = editingText.trim();
    if (!text || !editingId) return;
    setDemo((current) => ({
      ...current,
      queue: current.queue.map((item) => (item.id === editingId ? { ...item, text } : item)),
    }));
    setDialog(null);
    toast.success("队列消息已更新");
  }

  function resetDemo() {
    const initial = createInitialState();
    setDemo(initial);
    setDraft("");
    setDialog(null);
    window.sessionStorage.removeItem(STORAGE_KEY);
    toast.success("演示已重置");
  }

  return (
    <PersonalConversationShell
      title={session.title}
      defaultOpen
      initialView="workspace"
      outputs={[]}
      agents={[]}
      headerActions={
        <button
          type="button"
          onClick={resetDemo}
          className="inline-flex h-7 items-center gap-1 rounded-[6px] px-2 text-[12px] text-[#646c85] hover:bg-[#f5f7fc] hover:text-[#0f131f]"
          aria-label="重置演示"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          重置
        </button>
      }
    >
      <div className="flex min-h-0 flex-1 flex-col bg-white">
        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-6 lg:px-10">
          <div className="mx-auto flex w-full max-w-4xl flex-col gap-5">
            <UserMessageEvent content="输出对我们产品的发展建议" />

            <section className="rounded-[12px] border border-[#ebeef5] bg-[#fafbfe] px-4 py-4">
              {demo.currentTask ? (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2 text-[14px] text-[#4a5169]">
                      <Sparkles className="h-4 w-4 text-[#184ff2]" />
                      <span>正在处理</span>
                      <span className="max-w-[460px] truncate font-medium text-[#0f131f]">{demo.currentTask}</span>
                    </div>
                    <Button type="button" variant="outline" size="sm" onClick={completeCurrentTask} className="h-8 rounded-[8px] border-[#dfe2eb] text-xs">
                      模拟完成当前响应
                    </Button>
                  </div>
                  {demo.guidance.length > 0 ? (
                    <div className="mt-3 space-y-1.5 border-l-2 border-[#184ff2] pl-3">
                      {demo.guidance.map((text, index) => (
                        <p key={`${index}-${text}`} className="text-xs leading-5 text-[#184ff2]">
                          引导：{text}
                        </p>
                      ))}
                    </div>
                  ) : null}
                </>
              ) : demo.paused ? (
                <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-[#4a5169]">
                  <span>当前响应已中断，队列已暂停</span>
                  <Button type="button" size="sm" onClick={resumeQueue} className="h-8 rounded-[8px] bg-[#184ff2] text-xs hover:bg-[#1443cf]">
                    <Sparkles className="mr-1 h-3.5 w-3.5" />
                    继续队列
                  </Button>
                </div>
              ) : (
                <p className="text-sm text-[#646c85]">
                  {demo.interruptedTask ? "当前响应已中断。" : "当前没有正在处理的响应。"}
                  {demo.completed.length > 0 ? ` 已完成 ${demo.completed.length} 项演示任务。` : ""}
                </p>
              )}
            </section>
          </div>
        </div>

        <div className="shrink-0 px-5 pb-4 pt-0 lg:px-10">
          <div className="mx-auto flex w-full max-w-4xl flex-col">
            {demo.queue.length > 0 ? (
              <section className="overflow-hidden rounded-t-[14px] border border-b-0 border-[#dfe2eb] bg-[#f5f7fc]">
                <div className="flex min-h-10 items-center justify-between gap-3 px-4">
                  <button type="button" onClick={() => setExpanded((value) => !value)} className="flex items-center gap-2 text-[13px] font-semibold text-[#0f131f]" aria-expanded={expanded}>
                    <ChevronDown className={cn("h-4 w-4 transition-transform", !expanded && "-rotate-90")} />
                    {demo.paused ? "队列已暂停" : "队列中任务"}
                    <span className="font-medium text-[#646c85]">{demo.queue.length}</span>
                  </button>
                  {demo.paused ? (
                    <button type="button" onClick={resumeQueue} className="rounded-md px-2.5 py-1 text-xs font-medium text-[#184ff2] hover:bg-white">
                      继续
                    </button>
                  ) : null}
                </div>

                {expanded ? (
                  <ol className="divide-y divide-[#ebeef5] px-2 pb-2">
                    {demo.queue.map((item, index) => (
                      <li key={item.id} className="group flex min-h-10 items-center gap-2 rounded-lg px-2.5 py-1 hover:bg-white">
                        <span className="min-w-0 flex-1 truncate text-[13px] text-[#292f42]">{item.text}</span>
                        <div className="flex shrink-0 items-center gap-0.5">
                          <button
                            type="button"
                            disabled={!isBusy && !(demo.paused && demo.interruptedTask)}
                            onClick={() => guideWith(item)}
                            title={demo.paused && demo.interruptedTask ? "引导并继续当前会话" : isBusy ? "引导当前响应" : "当前没有可继续的会话"}
                            aria-label={`引导当前会话：${item.text}`}
                            className="inline-flex h-7 items-center gap-1 rounded-md px-2 text-xs text-[#646c85] hover:bg-[#edf5ff] hover:text-[#184ff2] disabled:cursor-not-allowed disabled:opacity-40"
                          >
                            <CornerUpRight className="h-3.5 w-3.5" />
                            引导
                          </button>
                          <button
                            type="button"
                            disabled={index === 0}
                            onClick={() => pinToTop(item.id)}
                            title={index === 0 ? "已在队首" : "置顶"}
                            aria-label={`置顶：${item.text}`}
                            className="flex h-7 w-7 items-center justify-center rounded-md text-[#646c85] hover:bg-[#f5f7fc] hover:text-[#0f131f] disabled:cursor-not-allowed disabled:opacity-40"
                          >
                            <ChevronsUp className="h-3.5 w-3.5" />
                          </button>
                          <button type="button" onClick={() => openEdit(item)} title="编辑" aria-label={`编辑：${item.text}`} className="flex h-7 w-7 items-center justify-center rounded-md text-[#646c85] hover:bg-[#f5f7fc] hover:text-[#0f131f]">
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setDemo((current) => {
                                const queue = current.queue.filter((queueItem) => queueItem.id !== item.id);
                                return { ...current, queue, paused: queue.length > 0 && current.paused };
                              });
                              toast.success("已从队列移除");
                            }}
                            title="删除"
                            aria-label={`删除：${item.text}`}
                            className="flex h-7 w-7 items-center justify-center rounded-md text-[#646c85] hover:bg-[#ffe8e8] hover:text-[#e52e2d]"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </li>
                    ))}
                  </ol>
                ) : null}
              </section>
            ) : null}
            <QueueDemoComposer
              draft={draft}
              onDraftChange={setDraft}
              onSend={handleSend}
              isBusy={isBusy}
              onInterrupt={interruptCurrentTask}
            />
          </div>
        </div>
      </div>

      <Dialog open={dialog === "edit"} onOpenChange={(open) => !open && setDialog(null)}>
        <DialogContent className="gap-0 rounded-2xl border-slate-200 p-0 sm:max-w-[480px]">
          <DialogHeader className="px-6 pb-2 pt-5">
            <DialogTitle className="text-base">编辑排队消息</DialogTitle>
            <DialogDescription>修改后仍保留在原来的队列位置。</DialogDescription>
          </DialogHeader>
          <div className="px-6 py-3">
            <Textarea autoFocus value={editingText} onChange={(event) => setEditingText(event.target.value)} className="min-h-28 resize-y rounded-xl border-slate-200" />
          </div>
          <DialogFooter className="gap-2 px-6 py-4 sm:justify-end">
            <Button type="button" variant="outline" onClick={() => setDialog(null)} className="rounded-full">
              取消
            </Button>
            <Button type="button" onClick={saveEdit} disabled={!editingText.trim()} className="rounded-full bg-[#184ff2] hover:bg-[#1443cf]">
              <Check className="mr-1 h-4 w-4" />
              保存
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </PersonalConversationShell>
  );
}
