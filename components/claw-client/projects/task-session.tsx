"use client";

import { useEffect, useRef, useState } from "react";
import { Button, Input } from "@arco-design/web-react";
import { ArrowLeft } from "lucide-react";
import { UserMessageEvent } from "@/components/claw-client/conversation-events";
import type { SidebarFileRequest } from "@/components/claw-client/personal-chat-context";
import { AgentMark } from "@/components/claw-client/work/agent-mark";
import { TaskStatus } from "@/components/claw-client/work/task-card";
import { findWorkAgent, nameWithDevice } from "@/components/claw-client/work/work-agents";
import { useWork } from "@/components/claw-client/work/work-store";
import { RunTurn } from "@/components/claw-client/work/work-thread-view";
import { currentRun, type WorkTask } from "@/components/claw-client/work/work-types";

/** 任务自己的会话：看完整过程，也可以接着说。 */
export function TaskSession({ threadId, task, onBack, onOpenFile }: { threadId: string; task: WorkTask; onBack: () => void; onOpenFile: (file: SidebarFileRequest) => void }) {
  const { agents, sendToTask, stop } = useWork();
  const [text, setText] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);
  const agent = findWorkAgent(agents, task.agentId);
  const run = currentRun(task);
  const busy = run.status === "running" || run.status === "waiting";

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight });
  }, [run.id, run.shown]);

  const send = () => {
    const value = text.trim();
    if (!value || busy) return;
    sendToTask(threadId, task.id, value, "default");
    setText("");
  };

  return (
    <div className="flex h-full min-h-0 flex-col">
      <header className="flex shrink-0 items-center gap-2.5 border-b border-[#ebeef5] px-4 py-3">
        <button type="button" onClick={onBack} aria-label="返回任务列表" className="flex h-7 w-7 items-center justify-center rounded-[6px] text-[#292f42] hover:bg-[rgba(15,19,31,0.05)]">
          <ArrowLeft className="h-4 w-4" />
        </button>
        <AgentMark agent={agent} size={28} />
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-[14px] leading-[22px] font-semibold text-[#0f131f]">{task.title}</h2>
          <p className="truncate text-[12px] leading-[18px] text-[#646c85]">{nameWithDevice(agent)}</p>
        </div>
        <TaskStatus status={run.status} />
      </header>
      <div ref={scrollRef} className="min-h-0 flex-1 space-y-5 overflow-y-auto px-4 py-4">
        {task.runs.map((item) => (
          <div key={item.id} className="space-y-4">
            <UserMessageEvent content={item.prompt} compact />
            <RunTurn run={item} agent={agent} expanded onOpenFile={onOpenFile} />
          </div>
        ))}
      </div>
      <footer className="shrink-0 border-t border-[#ebeef5] p-3">
        <Input.TextArea
          value={text}
          onChange={setText}
          disabled={busy}
          autoSize={{ minRows: 2, maxRows: 5 }}
          placeholder={busy ? "这一轮做完后可以接着说" : `接着对 ${agent.name} 说`}
          aria-label="接着说"
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
              event.preventDefault();
              send();
            }
          }}
        />
        <div className="mt-2 flex justify-end gap-2">
          {busy ? (
            <Button size="small" type="secondary" onClick={() => stop(threadId, run.id)}>
              停止
            </Button>
          ) : null}
          <Button size="small" type="primary" disabled={!text.trim() || busy} onClick={send}>
            发送
          </Button>
        </div>
      </footer>
    </div>
  );
}
