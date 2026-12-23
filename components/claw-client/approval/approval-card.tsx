"use client";

import { Button } from "@arco-design/web-react";
import type { ApprovalAsk, ApprovalDecision } from "@/components/claw-client/work/work-types";

/** 停在输入框上方的审批卡。命中几类就一起问，只点一次。 */
export function ApprovalCard({
  agentName,
  place,
  asks,
  detail,
  hint,
  onDecide,
}: {
  agentName: string;
  /** 它在哪里运行，如“DSH · MacBook Pro” */
  place?: string;
  asks: ApprovalAsk[];
  /** 具体的命令、文件或网址 */
  detail?: string;
  /** 右上角的说明，如“后面还有 1 项” */
  hint?: string;
  onDecide: (decision: ApprovalDecision) => void;
}) {
  return (
    <section aria-label={`${[agentName, place].filter(Boolean).join("，")} 等待批准`} className="w-full rounded-[16px] border border-[#d5e1f4] bg-white p-4 shadow-[0_6px_24px_rgba(39,115,255,0.08)]">
      <header className="flex items-center gap-2 text-[14px] leading-[22px]">
        <span className="shrink-0 rounded-[4px] bg-[#edf5ff] px-1.5 text-[12px] leading-5 font-medium text-[#184ff2]">等待批准</span>
        <span className="min-w-0 flex-1 truncate text-[#646c85]">
          {place ? <span className="mr-2 text-[#292f42]">{agentName}</span> : agentName}
          {place}
        </span>
        {hint ? <span className="shrink-0 text-[12px] text-[#646c85] tabular-nums">{hint}</span> : null}
      </header>
      <div className="mt-2 space-y-0.5">
        {asks.map((ask) => (
          <p key={ask.question} className="text-[14px] leading-6 font-medium text-[#0f131f]">
            {ask.question}
          </p>
        ))}
      </div>
      {detail ? <pre className="mt-2 max-h-[120px] overflow-auto rounded-[8px] bg-[#f5f7fc] px-3 py-2 font-mono text-[12px] leading-5 break-all whitespace-pre-wrap text-[#292f42]">{detail}</pre> : null}
      <div className="mt-3 flex flex-wrap gap-2">
        <Button type="primary" onClick={() => onDecide("once")}>
          允许一次
        </Button>
        <Button type="secondary" onClick={() => onDecide("session")}>
          允许本对话
        </Button>
        <Button type="secondary" onClick={() => onDecide("deny")}>
          拒绝
        </Button>
      </div>
    </section>
  );
}
