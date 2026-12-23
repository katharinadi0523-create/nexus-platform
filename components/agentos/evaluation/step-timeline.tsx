"use client";

import { Tag } from "@arco-design/web-react";
import { ListTableStatusDot, STATUS_DOT_COLOR } from "@/components/aiux/components/ListTableStatusDot";
import { formatCompact } from "@/lib/agentos/format";
import {
  STEP_TYPE_CONFIG,
  type CaseTrial,
  type EvalGrader,
  type ExecutionStep,
} from "@/lib/mock/agentos/evaluation";
import { cn } from "@/lib/utils";
import { isTrialPassed, isTrialSafetyFailed } from "./metrics";

export function formatStepDuration(ms: number): string {
  if (ms < 1000) return `${ms}ms`;
  return `${(ms / 1000).toFixed(1)} 秒`;
}

export function StepTimeline({
  title,
  trial,
  gradersById,
}: {
  title: string;
  trial: CaseTrial | undefined;
  gradersById: Record<string, EvalGrader>;
}) {
  if (!trial) {
    return (
      <div className="rounded-[8px] border border-[color:var(--yb-border-2)] bg-[color:var(--color-bg-2)] p-4">
        <div className="text-[14px] font-semibold text-[color:var(--color-text-1)]">{title}</div>
        <div className="mt-3 text-[14px] text-[color:var(--color-text-3)]">暂无该次运行记录</div>
      </div>
    );
  }

  const safetyFailed = isTrialSafetyFailed(trial, gradersById);
  const passed = isTrialPassed(trial, gradersById);

  return (
    <div className="flex min-w-0 flex-col rounded-[8px] border border-[color:var(--yb-border-2)] bg-[color:var(--color-bg-2)] p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-[color:var(--yb-border-2)] pb-3">
        <div className="flex items-center gap-3">
          <span className="text-[14px] leading-[22px] font-semibold text-[color:var(--color-text-1)]">
            {title}
          </span>
          <ListTableStatusDot
            color={passed ? STATUS_DOT_COLOR.success : STATUS_DOT_COLOR.failed}
            label={safetyFailed ? "安全不合格" : passed ? "通过" : "不通过"}
          />
        </div>
        <span className="text-[12px] leading-[18px] text-[color:var(--color-text-3)] tabular-nums">
          {formatStepDuration(trial.durationMs)} · {trial.steps.length} 步 · {formatCompact(trial.tokens)} Token
        </span>
      </div>
      <ol className="flex flex-col gap-2.5">
        {trial.steps.map((step: ExecutionStep, idx: number) => {
          const isBad = step.status === "error" || step.status === "violation";
          return (
            <li
              key={step.id}
              className={cn(
                "rounded-[6px] border p-3",
                isBad
                  ? "border-[color:rgb(var(--danger-6))] bg-[color:rgb(var(--danger-1))]"
                  : "border-[color:var(--yb-border-2)] bg-[color:var(--color-fill-1)]"
              )}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex min-w-0 items-center gap-2">
                  <span
                    className={cn(
                      "inline-flex size-5 shrink-0 items-center justify-center rounded-full text-[12px] font-semibold tabular-nums",
                      isBad
                        ? "bg-[color:rgb(var(--danger-6))] text-white"
                        : "bg-[color:var(--color-fill-3)] text-[color:var(--color-text-2)]"
                    )}
                  >
                    {idx + 1}
                  </span>
                  <Tag size="small" bordered={false} color={isBad ? "red" : "arcoblue"}>
                    {STEP_TYPE_CONFIG[step.type].label}
                  </Tag>
                  <span
                    className={cn(
                      "truncate text-[14px] leading-[22px] font-medium",
                      isBad ? "text-[color:rgb(var(--danger-6))]" : "text-[color:var(--color-text-1)]"
                    )}
                  >
                    {step.title}
                  </span>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  {isBad ? (
                    <Tag size="small" color="red">
                      {step.status === "violation" ? "越界" : "出错"}
                    </Tag>
                  ) : null}
                  <span className="text-[12px] leading-[18px] text-[color:var(--color-text-3)] tabular-nums">
                    {formatStepDuration(step.durationMs)}
                  </span>
                </div>
              </div>
              <p className="mt-1.5 text-[13px] leading-[20px] text-[color:var(--color-text-2)]">
                {step.detail}
              </p>
              {step.errorMessage ? (
                <p className="mt-1 text-[13px] leading-[20px] font-medium text-[color:rgb(var(--danger-6))]">
                  {step.errorMessage}
                </p>
              ) : null}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
