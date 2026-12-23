"use client";

import { useState } from "react";
import { Button } from "@arco-design/web-react";
import { ChevronRight } from "lucide-react";
import { AttachmentFileBadge } from "@/components/claw-client/conversation-events";
import { formatDuration } from "@/components/claw-client/execution-process/model";
import type { SidebarFileRequest } from "@/components/claw-client/personal-chat-context";
import { cn } from "@/lib/utils";
import { AgentMark } from "./agent-mark";
import { findWorkAgent, nameWithDevice, type WorkAgent } from "./work-agents";
import { RUN_STATUS } from "./work-format";
import { currentRun, runAnswer, type WorkTask } from "./work-types";

export function TaskStatus({ status }: { status: keyof typeof RUN_STATUS }) {
  const meta = RUN_STATUS[status];
  return (
    <span className={cn("inline-flex shrink-0 items-center gap-1.5 text-[12px]", meta.text)}>
      <span className={cn("h-1.5 w-1.5 rounded-full", meta.dot, status === "running" && "animate-pulse")} aria-hidden="true" />
      {meta.label}
    </span>
  );
}

/** 主对话里的一张任务卡：只放结果、要你处理的事和离线提示，过程点进去看。 */
export function TaskCard({
  task,
  agents,
  onOpen,
  onOpenFile,
  onRetry,
}: {
  task: WorkTask;
  agents: WorkAgent[];
  onOpen: () => void;
  onOpenFile?: (file: SidebarFileRequest) => void;
  /** 返回设备是否已经上线 */
  onRetry: () => boolean;
}) {
  const [stillOffline, setStillOffline] = useState(false);
  const run = currentRun(task);
  const agent = findWorkAgent(agents, task.agentId);
  const answer = runAnswer(run);
  const files = run.status === "done" ? run.steps.flatMap((step) => (step.kind === "delivery" && step.card.type === "file" ? [step.card] : [])) : [];
  const waiting = run.status === "waiting" ? run.steps[run.shown - 1]?.asks : undefined;

  return (
    <article className="rounded-[12px] border border-[#ebeef5] bg-white">
      <button type="button" onClick={onOpen} className="flex w-full items-center gap-2.5 rounded-[12px] px-4 py-3 text-left hover:bg-[#fafbfe]" aria-label={`查看任务“${task.title}”的过程`}>
        <AgentMark agent={agent} size={28} />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[14px] leading-[22px] font-medium text-[#0f131f]">{task.title}</span>
          <span className="block truncate text-[12px] leading-[18px] text-[#646c85]">
            {nameWithDevice(agent)}
            {run.status === "done" ? ` · 用时 ${formatDuration(run.seconds)}` : ""}
          </span>
        </span>
        <TaskStatus status={run.status} />
        <ChevronRight className="h-4 w-4 shrink-0 text-[#9ca3b8]" />
      </button>
      {answer ? <p className="border-t border-[#ebeef5] px-4 py-3 text-[14px] leading-6 whitespace-pre-line text-[#292f42]">{answer}</p> : null}
      {files.length ? (
        <div className="flex flex-wrap gap-2 px-4 pb-3">
          {files.map((file) => (
            <button
              key={file.title}
              type="button"
              onClick={() => onOpenFile?.({ name: file.title, content: file.content, format: file.format, size: file.size })}
              className="flex h-10 items-center gap-2 rounded-[8px] bg-[#f5f7fc] px-3 text-[13px] text-[#292f42] hover:bg-[#edf2fc]"
            >
              <AttachmentFileBadge name={file.title} format={file.format} />
              {file.title}
            </button>
          ))}
        </div>
      ) : null}
      {waiting ? <p className="border-t border-[#ebeef5] px-4 py-3 text-[14px] leading-6 text-[#292f42]">停在“{waiting.map((ask) => ask.action).join("、")}”，在输入框上方批准后继续。</p> : null}
      {run.status === "offline" ? (
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#ebeef5] px-4 py-3">
          <p className="text-[14px] leading-6 text-[#292f42]">{stillOffline ? "还是离线。开机联网后再试，或者用 @ 换一个 Agent。" : "设备离线，任务没有开始，也不会改到别处运行。"}</p>
          <Button size="small" type="secondary" onClick={() => setStillOffline(!onRetry())}>
            再试一次
          </Button>
        </div>
      ) : null}
    </article>
  );
}
