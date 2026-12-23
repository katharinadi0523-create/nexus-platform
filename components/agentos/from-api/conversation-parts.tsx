"use client";

import type { ReactNode } from "react";
import { IconCheckCircleFill, IconLoading, IconRobot } from "@arco-design/web-react/icon";

export function UserSay({ children }: { children: ReactNode }) {
  return (
    <div className="flex justify-end">
      <div className="max-w-[85%] rounded-[8px] bg-[color:var(--color-fill-2)] px-3 py-2 text-[14px] leading-[22px] break-words whitespace-pre-wrap text-[color:var(--color-text-1)]">
        {children}
      </div>
    </div>
  );
}

export function AgentSay({ children }: { children: ReactNode }) {
  return (
    <div className="flex items-start gap-2">
      <span className="mt-0.5 inline-flex size-6 shrink-0 items-center justify-center rounded-[4px] bg-[color:rgb(var(--primary-1))] text-[color:rgb(var(--primary-6))]">
        <IconRobot />
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-3 text-[14px] leading-[22px] text-[color:var(--color-text-1)]">{children}</div>
    </div>
  );
}

/** Agent 要你确认的事。答完以后收起，不再占地方。 */
export function AskCard({ children, footer }: { children: ReactNode; footer: ReactNode }) {
  return (
    <div className="flex flex-col gap-4 rounded-[4px] border border-[color:var(--yb-border-2)] bg-[color:var(--color-bg-2)] p-4">
      {children}
      <div className="flex items-center gap-2">{footer}</div>
    </div>
  );
}

export function AskField({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-2">
      <div className="text-[14px] leading-[22px] font-semibold text-[color:var(--color-text-1)]">{label}</div>
      {children}
    </div>
  );
}

export function StepLine({ done, children }: { done: boolean; children: ReactNode }) {
  return (
    <div className="flex items-center gap-2 text-[color:var(--color-text-2)]">
      {done ? <IconCheckCircleFill style={{ color: "rgb(var(--success-6))" }} /> : <IconLoading style={{ color: "rgb(var(--primary-6))" }} />}
      <span className="min-w-0">{children}</span>
    </div>
  );
}
