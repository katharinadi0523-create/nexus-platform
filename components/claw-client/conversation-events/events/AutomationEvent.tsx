"use client";

import { useState } from "react";
import { Clock, Cpu, Pencil } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import type { AutomationTask } from "@/lib/mock/my-claw/automation";
import {
  EventDetailView,
  EventTimelineItemShell,
  type ProjectedEventData,
} from "../event-registry";

export interface AutomationEventProps {
  event: ProjectedEventData;
  showConnector?: boolean;
}

export function AutomationEvent({ event, showConnector = false }: AutomationEventProps) {
  const [open, setOpen] = useState(false);

  return (
    <EventTimelineItemShell
      event={event}
      open={open}
      onToggle={() => setOpen((prev) => !prev)}
      showConnector={showConnector}
    >
      {event.details.map((item, idx) => (
        <EventDetailView key={`${event.key}-${idx}`} detail={item.detail} tool={item.tool} />
      ))}
    </EventTimelineItemShell>
  );
}

export interface AutomationDeliveryCardProps {
  title: string;
  meta?: string;
  task?: AutomationTask;
  onOpenDetail?: (task: AutomationTask) => void;
}

export function AutomationDeliveryCard({
  title,
  meta,
  task,
  onOpenDetail,
}: AutomationDeliveryCardProps) {
  const subtitle = task ? `自动化任务 · ${task.trigger_summary}` : meta || "自动化任务";

  return (
    <button
      type="button"
      onClick={() => task && onOpenDetail?.(task)}
      disabled={!task}
      className="flex w-full max-w-[340px] items-center gap-3 rounded-[12px] border border-[#ebeef5] bg-white px-3.5 py-2.5 text-left shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition hover:border-[#c9d7f8] hover:bg-[#f8faff] disabled:cursor-default disabled:hover:border-[#ebeef5] disabled:hover:bg-white"
    >
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[8px] bg-[#f4f6fa] text-[#646c85]">
        <Clock className="h-4 w-4" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[13px] font-medium text-[#0f131f]">{title}</span>
        <span className="mt-0.5 block truncate text-[11px] text-[#646c85]">{subtitle}</span>
      </span>
    </button>
  );
}

export interface AutomationTaskDetailModalProps {
  task: AutomationTask | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onEdit?: (task: AutomationTask) => void;
}

/**
 * Figma `2301:47523`: 定时任务详情弹窗
 * - 标题 + 铅笔编辑按钮（点击打开自动化编辑弹窗）
 * - 触发周期 + 模型标签（`执行`）
 * - 任务描述（为空时不显示）
 * - 执行提示词
 * - 推送渠道（为空时不显示）
 * - max-height: 600px
 */
export function AutomationTaskDetailModal({
  task,
  open,
  onOpenChange,
  onEdit,
}: AutomationTaskDetailModalProps) {
  if (!task) return null;
  const channels = task.delivery_channel ? task.delivery_channel.split(/[,，、]/).map((s) => s.trim()).filter(Boolean) : [];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[600px] flex-col gap-0 overflow-hidden rounded-[14px] border-[#ebeef5] p-0 sm:max-w-[540px]">
        <DialogHeader className="shrink-0 px-6 pb-3 pt-5 text-left">
          <div className="flex items-center gap-2 pr-6">
            <DialogTitle className="min-w-0 truncate text-[16px] font-semibold text-[#0f131f]">
              {task.name}
            </DialogTitle>
            {onEdit ? (
              <button
                type="button"
                onClick={() => onEdit(task)}
                aria-label="编辑定时任务"
                title="编辑定时任务"
                className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-[6px] text-[#646c85] transition hover:bg-[#f5f7fc] hover:text-[#184ff2]"
              >
                <Pencil className="h-3.5 w-3.5" />
              </button>
            ) : null}
          </div>
          <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[12px] text-[#4a5169]">
            <span className="inline-flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5 text-[#646c85]" />
              <span>{task.trigger_summary}</span>
            </span>
            <span className="inline-flex items-center gap-1.5 text-[#646c85]">
              <Cpu className="h-3.5 w-3.5" />
              <span>{task.claw_id ? "Qwen4-35B-A3B" : "Qwen3.8-27B"}</span>
              <span className="text-[#9ca3b8]">执行</span>
            </span>
          </div>
        </DialogHeader>

        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-6 pb-6 pt-2">
          {task.description?.trim() ? (
            <section className="space-y-1.5">
              <h3 className="text-[12px] font-medium text-[#292f42]">任务描述</h3>
              <div className="rounded-[8px] bg-[#f5f7fc] px-3.5 py-3 text-[13px] leading-6 text-[#4a5169]">
                {task.description}
              </div>
            </section>
          ) : null}

          <section className="space-y-1.5">
            <h3 className="text-[12px] font-medium text-[#292f42]">执行提示词</h3>
            <div className="rounded-[8px] bg-[#f5f7fc] px-3.5 py-3 text-[13px] leading-6 whitespace-pre-line text-[#4a5169]">
              {task.instruction || "无执行提示词"}
            </div>
          </section>

          {channels.length > 0 ? (
            <section className="flex flex-wrap items-center gap-2 pt-1">
              <span className="text-[12px] text-[#646c85]">推送渠道</span>
              {channels.map((ch) => (
                <span
                  key={ch}
                  className="inline-flex h-7 items-center rounded-[6px] border border-[#ebeef5] bg-[#f8f9fc] px-2.5 text-[12px] text-[#292f42]"
                >
                  {ch}
                </span>
              ))}
            </section>
          ) : null}
        </div>
      </DialogContent>
    </Dialog>
  );
}
