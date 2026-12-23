"use client";

import { useEffect, useRef, useState } from "react";
import { Button, Input } from "@arco-design/web-react";
import { IconDown, IconRight } from "@arco-design/web-react/icon";
import type { AgentDetail } from "@/lib/mock/agentos/agent-details";
import type { AgentRecord } from "@/lib/mock/agentos/agents";

interface DebugTurn {
  id: number;
  question: string;
  answer?: string;
  steps: string[];
}

function buildSteps(agent: AgentRecord, detail: AgentDetail) {
  if (agent.kind === "a2a" || agent.kind === "api") return [];
  return [
    "理解任务，列出要做的几步",
    ...(detail.skills[0] ? [`调用技能「${detail.skills[0]}」`] : ["读取工作目录里的文件"]),
    ...(detail.connectors[0] ? [`通过连接器「${detail.connectors[0]}」查询`] : []),
    "核对结果并整理回复",
  ];
}

function Turn({ turn, agentName }: { turn: DebugTurn; agentName: string }) {
  const [open, setOpen] = useState(false);

  return (
    <div className="space-y-3">
      <p className="ml-auto w-fit max-w-[75%] rounded-[8px] bg-[color:rgb(var(--primary-1))] px-3 py-2 text-[14px] leading-[22px] whitespace-pre-line text-[color:var(--color-text-1)]">
        {turn.question}
      </p>
      <div className="max-w-[85%] text-[14px] leading-[22px] text-[color:var(--color-text-1)]">
        <div className="mb-1 text-[12px] leading-[18px] text-[color:var(--color-text-3)]">{agentName}</div>
        {turn.answer === undefined ? (
          <span className="text-[color:var(--color-text-3)]">正在处理</span>
        ) : (
          <>
            {turn.steps.length ? (
              <>
                <button
                  type="button"
                  aria-expanded={open}
                  onClick={() => setOpen((value) => !value)}
                  className="mb-1 inline-flex items-center gap-1 text-[color:var(--color-text-3)] hover:text-[color:var(--color-text-1)]"
                >
                  {open ? <IconDown /> : <IconRight />}
                  执行过程，{turn.steps.length} 步
                </button>
                {open ? (
                  <ol className="mb-2 list-decimal space-y-1 pl-6 text-[color:var(--color-text-2)]">
                    {turn.steps.map((step) => (
                      <li key={step}>{step}</li>
                    ))}
                  </ol>
                ) : null}
              </>
            ) : null}
            <p>{turn.answer}</p>
          </>
        )}
      </div>
    </div>
  );
}

export function AgentDebugTab({ agent, detail }: { agent: AgentRecord; detail: AgentDetail }) {
  const [turns, setTurns] = useState<DebugTurn[]>([]);
  const [draft, setDraft] = useState("");
  const timerRef = useRef<number | undefined>(undefined);
  const offline = agent.health === "offline";
  const busy = turns.some((turn) => turn.answer === undefined);

  useEffect(() => () => window.clearTimeout(timerRef.current), []);

  const send = () => {
    const question = draft.trim();
    if (!question || busy || offline) return;
    const id = turns.length + 1;
    setTurns([...turns, { id, question, steps: buildSteps(agent, detail) }]);
    setDraft("");
    timerRef.current = window.setTimeout(() => {
      setTurns((current) =>
        current.map((turn) =>
          turn.id === id ? { ...turn, answer: `已经收到“${question.slice(0, 40)}”。这次处理正常，配置可以使用。` } : turn
        )
      );
    }, 1000);
  };

  return (
    <div className="mx-auto flex h-full min-h-[420px] max-w-[800px] flex-col">
      <div className="min-h-0 flex-1 space-y-6 overflow-y-auto pb-4" aria-live="polite">
        {turns.length ? (
          turns.map((turn) => <Turn key={turn.id} turn={turn} agentName={agent.name} />)
        ) : (
          <p className="pt-16 text-center text-[14px] leading-[22px] text-[color:var(--color-text-3)]">
            {offline ? `${agent.location} 离线，连上以后才能调试。` : "发一条任务，看看它怎么处理。调试不会影响正在运行的任务。"}
          </p>
        )}
      </div>
      <div className="flex shrink-0 items-end gap-2">
        <Input.TextArea
          value={draft}
          onChange={setDraft}
          disabled={offline}
          placeholder="输入任务，Enter 发送，Shift + Enter 换行"
          autoSize={{ minRows: 2, maxRows: 6 }}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
              event.preventDefault();
              send();
            }
          }}
        />
        <Button type="primary" disabled={offline || busy || !draft.trim()} onClick={send}>
          发送
        </Button>
      </div>
    </div>
  );
}
