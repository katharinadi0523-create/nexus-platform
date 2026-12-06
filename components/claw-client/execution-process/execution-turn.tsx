"use client";

import { useEffect, useMemo, useState } from "react";
import { Check } from "lucide-react";
import {
  ArtifactDeliveryEvent,
  AutomationDeliveryCard,
  AutomationTaskDetailModal,
  ClarifyInterventionEvent,
  ConversationEventRenderer,
  InterruptErrorEvent,
  MessageActionBar,
  SegmentGroupEvent,
  SkillDeliveryCard,
  ThinkingEvent,
  TurnStatusHeader,
} from "@/components/claw-client/conversation-events";
import {
  usePersonalChatContext,
  type SidebarFileRequest,
} from "@/components/claw-client/personal-chat-context";
import { AutomationTaskDialog, cloneTask, type TaskFormState } from "@/components/my-claw/automation/automation-task-dialog";
import type { AutomationTask } from "@/lib/mock/my-claw/automation";
import { formatClock, formatDuration, projectTurn, type RawItem, type TurnState } from "./model";

/** 运行中计时：从 base 开始逐秒走，ticking=false 时停住。 */
export function useLiveSeconds(base: number, ticking: boolean) {
  const [state, setState] = useState({ base, extra: 0 });
  const extra = state.base === base ? state.extra : 0;
  useEffect(() => {
    if (!ticking) return;
    const timer = window.setInterval(() => {
      setState((current) => (current.base === base ? { base, extra: current.extra + 1 } : { base, extra: 1 }));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [base, ticking]);
  return base + extra;
}

export interface ExecutionTurnProps {
  items: RawItem[];
  runningId: string | null;
  state: TurnState;
  /** 已用秒数（运行中会继续走）。 */
  elapsed: number;
  /** 计时是否在走；澄清卡片被用户交互后停住。 */
  ticking?: boolean;
  /** 默认是否展开步骤详情；子智能体详情内可传 true。 */
  defaultExpanded?: boolean;
  onClarifyInteract?: () => void;
  onClarifyAnswer?: (value: string) => void;
  onRetry?: () => void;
  onOpenFile?: (file: SidebarFileRequest) => void;
  onOpenSubAgent?: (agentName: string) => void;
}

export function ExecutionTurn({
  items,
  runningId,
  state,
  elapsed,
  ticking = false,
  defaultExpanded,
  onClarifyInteract,
  onClarifyAnswer,
  onRetry,
  onOpenFile,
  onOpenSubAgent,
}: ExecutionTurnProps) {
  const personalChat = usePersonalChatContext();
  const projected = useMemo(() => projectTurn(items, runningId), [items, runningId]);
  const live = state === "running" || state === "waiting";
  const seconds = useLiveSeconds(elapsed, live && ticking);
  // 只有“已完成”整体收成状态行；运行中、中断、停止都保持展开（子智能体详情可覆写）。
  const openByDefault = defaultExpanded ?? state !== "done";
  const [expandState, setExpandState] = useState<{ when: boolean; open: boolean }>({ when: openByDefault, open: openByDefault });
  const expanded = expandState.when === openByDefault ? expandState.open : openByDefault;
  const [detailTask, setDetailTask] = useState<AutomationTask | null>(null);
  const [taskForm, setTaskForm] = useState<TaskFormState | null>(null);

  const openFile = (file: SidebarFileRequest) => {
    const handler = onOpenFile ?? personalChat?.openFileInSidebar;
    handler?.(file);
  };
  const openSubAgent = (agentName: string) => {
    const handler = onOpenSubAgent ?? personalChat?.openSubAgentInSidebar;
    handler?.(agentName);
  };

  let statusText: string;
  if (state === "running") statusText = `正在执行，用时 ${formatClock(seconds)}`;
  else if (state === "waiting") statusText = `等待你确认，用时 ${formatClock(seconds)}`;
  else if (state === "done") statusText = `已完成，用时 ${formatDuration(seconds)}`;
  else if (state === "interrupted") statusText = `已中断，用时 ${formatDuration(seconds)}`;
  else statusText = `已停止，用时 ${formatDuration(seconds)}`;

  const fileDeliveries = projected.deliveries.filter((card) => card.type === "file");
  const otherDeliveries = projected.deliveries.filter((card) => card.type !== "file");

  return (
    <div className="space-y-3 px-1">
      <div>
        <TurnStatusHeader
          statusText={statusText}
          live={live}
          interrupted={state === "interrupted"}
          expanded={expanded}
          onToggle={() => setExpandState({ when: openByDefault, open: !expanded })}
        />

        {expanded ? (
          <div className="mt-2 space-y-1 pl-1">
            {projected.blocks.map((block, blockIdx) => {
              if (block.type === "thinking") {
                return (
                  <ThinkingEvent
                    key={block.key}
                    seconds={block.seconds}
                    text={block.text}
                    running={block.running}
                    showConnector={blockIdx < projected.blocks.length - 1}
                    showTerminalDot={live && blockIdx === projected.blocks.length - 1}
                  />
                );
              }
              if (block.type === "narration") {
                return (
                  <p key={block.key} className="py-1.5 text-[14px] leading-6 whitespace-pre-line text-[#0f131f]">
                    {block.text}
                  </p>
                );
              }
              if (block.type === "segment") {
                return (
                  <SegmentGroupEvent
                    key={block.key}
                    segmentKey={block.key}
                    header={block.header}
                    icon={block.icon}
                    running={block.running}
                    defaultOpen={block.running}
                  >
                    {block.rows.map((row, rowIdx) =>
                      row.type === "event" ? (
                        <ConversationEventRenderer
                          key={row.event.key}
                          event={row.event}
                          showConnector={rowIdx < block.rows.length - 1}
                          onPreview={(file) => openFile({ name: file.file, content: file.content })}
                          onOpenSubAgent={openSubAgent}
                        />
                      ) : (
                        <ThinkingEvent
                          key={row.key}
                          seconds={row.seconds}
                          text={row.text}
                          running={row.running}
                          showConnector={rowIdx < block.rows.length - 1}
                        />
                      ),
                    )}
                  </SegmentGroupEvent>
                );
              }
              if (block.type === "clarify") {
                return (
                  <ClarifyInterventionEvent
                    key={block.key}
                    question={block.item.question}
                    options={block.item.options}
                    answer={block.item.answer}
                    waiting={state === "waiting"}
                    onInteract={onClarifyInteract}
                    onAnswer={onClarifyAnswer}
                  />
                );
              }
              return <div key={block.key}>{block.item.render()}</div>;
            })}
          </div>
        ) : null}
      </div>

      {projected.interrupt ? (
        <InterruptErrorEvent message={projected.interrupt} onRetry={onRetry} />
      ) : null}

      {projected.answer ? (
        <div className="text-[14px] leading-7 whitespace-pre-line text-[#0f131f]">
          {projected.answer}
        </div>
      ) : null}

      {fileDeliveries.length > 0 ? (
        <ArtifactDeliveryEvent
          files={fileDeliveries.map((file) => ({
            title: file.title,
            meta: file.meta,
            format: file.format,
            size: file.size,
            content: file.content,
          }))}
          onPreviewFile={(file) =>
            openFile({
              name: file.title,
              format: file.format,
              size: file.size,
              content: file.content || `# ${file.title}\n\n${file.meta || "产物文件"}`,
            })
          }
        />
      ) : null}

      {otherDeliveries.length > 0 ? (
        <div className="flex flex-wrap gap-2.5">
          {otherDeliveries.map((card) =>
            card.type === "automation" ? (
              <AutomationDeliveryCard
                key={card.title}
                title={card.title}
                meta={card.meta}
                task={card.task}
                onOpenDetail={(task) => setDetailTask(task)}
              />
            ) : card.type === "skill" ? (
              <SkillDeliveryCard
                key={card.title}
                title={card.title}
                slug={card.slug}
                meta={card.meta}
                onClick={() =>
                  openFile({
                    name: `${card.title}.md`,
                    format: "MD",
                    content: `# ${card.title}\n\n- slug: \`${card.slug ?? card.title}\`\n- 说明：${card.meta ?? "技能配置已通过校验"}`,
                  })
                }
              />
            ) : (
              <span
                key={card.title}
                className="inline-flex items-center gap-2 rounded-[10px] border border-[#ebeef5] bg-white px-3 py-2 text-[12px] text-[#4a5169] shadow-[0_1px_2px_rgba(15,23,42,0.04)]"
              >
                <Check className="h-3.5 w-3.5 text-[#0cbf92]" />
                <span className="font-medium text-[#0f131f]">{card.title}</span>
                {card.meta ? <span className="text-[#9ca3b8]">{card.meta}</span> : null}
              </span>
            ),
          )}
        </div>
      ) : null}

      {state === "done" && (projected.answer || projected.deliveries.length > 0) ? (
        <MessageActionBar
          copyText={projected.answer}
          onRegenerate={onRetry}
        />
      ) : null}

      <AutomationTaskDetailModal
        task={detailTask}
        open={Boolean(detailTask)}
        onOpenChange={(open) => !open && setDetailTask(null)}
        onEdit={(task) => {
          setDetailTask(null);
          setTaskForm({ kind: "cron", mode: "edit", draft: cloneTask(task) });
        }}
      />

      {taskForm ? <AutomationTaskDialog form={taskForm} onFormChange={setTaskForm} /> : null}
    </div>
  );
}
