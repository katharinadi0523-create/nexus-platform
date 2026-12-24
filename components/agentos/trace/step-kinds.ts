import type { ComponentType } from "react";
import {
  IconBook,
  IconBranch,
  IconCloud,
  IconCode,
  IconRobot,
  IconThunderbolt,
  IconTool,
} from "@arco-design/web-react/icon";
import type { TraceStepKind } from "@/lib/mock/agentos/traces";

export interface TraceStepKindMeta {
  kind: TraceStepKind;
  label: string;
  color: string;
  Icon: ComponentType<{ className?: string; style?: { color?: string; fontSize?: number; width?: number; height?: number } }>;
}

export const TRACE_STEP_KINDS: TraceStepKindMeta[] = [
  { kind: "agent", label: "智能体", color: "rgb(var(--primary-6))", Icon: IconRobot },
  { kind: "model", label: "模型调用", color: "rgb(var(--purple-6))", Icon: IconThunderbolt },
  { kind: "knowledge", label: "知识检索", color: "rgb(var(--cyan-6))", Icon: IconBook },
  { kind: "tool", label: "工具调用", color: "rgb(var(--orangered-6))", Icon: IconTool },
  { kind: "skill", label: "技能", color: "rgb(var(--green-6))", Icon: IconCode },
  { kind: "sandbox", label: "沙箱", color: "rgb(var(--gold-6))", Icon: IconCloud },
  { kind: "subagent", label: "子智能体", color: "rgb(var(--magenta-6))", Icon: IconBranch },
];

export const TRACE_STEP_KIND_MAP = Object.fromEntries(TRACE_STEP_KINDS.map((item) => [item.kind, item])) as Record<
  TraceStepKind,
  TraceStepKindMeta
>;
