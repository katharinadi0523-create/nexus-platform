"use client";

import { FieldList, type Field } from "@/components/agentos/shared/field-list";
import { ListTableStatusDot, STATUS_DOT_COLOR } from "@/components/aiux/components/ListTableStatusDot";
import { TRACE_STATUS_LABEL, type TraceStep } from "@/lib/mock/agentos/traces";
import { formatDurationMs, formatOffsetMs, formatTokenPair } from "./format";
import { TRACE_STEP_KIND_MAP } from "./step-kinds";
import { TraceCopyBlock } from "./trace-copy-block";

export function TraceStepPanel({ step }: { step: TraceStep }) {
  const meta = TRACE_STEP_KIND_MAP[step.kind];
  const tokens = step.inputTokens + step.outputTokens;
  const fields: Field[] = [
    { label: "类型", value: meta.label },
    {
      label: "状态",
      value: (
        <ListTableStatusDot
          color={step.status === "success" ? STATUS_DOT_COLOR.success : STATUS_DOT_COLOR.failed}
          label={TRACE_STATUS_LABEL[step.status]}
        />
      ),
    },
    { label: "开始时刻", value: formatOffsetMs(step.startOffsetMs) },
    { label: "耗时", value: formatDurationMs(step.durationMs) },
  ];
  if (tokens > 0) fields.push({ label: "Token", value: formatTokenPair(step.inputTokens, step.outputTokens) });
  if (step.model) fields.push({ label: "模型", value: step.model });
  if (step.toolName) fields.push({ label: "工具", value: step.toolName });

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <FieldList columns={1} labelWidth={80} fields={fields} />
      {step.error ? (
        <div className="rounded-[4px] bg-[color:rgb(var(--danger-1))] px-3 py-2 text-[14px] leading-[22px] text-[color:rgb(var(--danger-6))]">
          {step.error}
        </div>
      ) : null}
      <div className="min-w-0">
        <div className="mb-2 text-[14px] leading-[22px] text-[color:var(--color-text-3)]">输入</div>
        <TraceCopyBlock text={step.input} label="输入" />
      </div>
      <div className="min-w-0">
        <div className="mb-2 text-[14px] leading-[22px] text-[color:var(--color-text-3)]">输出</div>
        {step.output.trim() ? (
          <TraceCopyBlock text={step.output} label="输出" />
        ) : (
          <div className="text-[14px] leading-[22px] text-[color:var(--color-text-3)]">无输出</div>
        )}
      </div>
    </div>
  );
}
