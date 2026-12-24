"use client";

import type { CSSProperties, ReactElement } from "react";
import Image from "next/image";
import Link from "next/link";
import { Select, Tag } from "@arco-design/web-react";
import { Bot, Braces, CloudCog, Link2, Network, SquareTerminal, UsersRound, Workflow, type LucideIcon } from "lucide-react";
import { ListTableStatusDot, STATUS_DOT_COLOR } from "@/components/aiux/components/ListTableStatusDot";
import { LIST_TABLE_NAME_LINK_CLASSNAME } from "@/components/aiux/patterns/listTableNameLink";
import { AGENT_KINDS, frameworkLabel, type AgentKind, type AgentKindMeta } from "@/lib/agentos/agent-kinds";
import { cn } from "@/lib/utils";
import {
  AGENT_HEALTH_LABEL,
  AGENT_PUBLISH_LABEL,
  agentRecords,
  type AgentHealth,
  type AgentPublishState,
  type AgentRecord,
} from "@/lib/mock/agentos/agents";
import { MY_CLAW_BRAND_ICON_SRC } from "@/lib/mock/my-claw/branding";

const HEALTH_COLOR: Record<AgentHealth, string> = {
  running: STATUS_DOT_COLOR.running,
  abnormal: STATUS_DOT_COLOR.failed,
  offline: STATUS_DOT_COLOR.stopped,
  stopped: STATUS_DOT_COLOR.stopped,
};

const PUBLISH_COLOR: Record<AgentPublishState, string> = {
  published: STATUS_DOT_COLOR.success,
  pending: STATUS_DOT_COLOR.warning,
  draft: STATUS_DOT_COLOR.stopped,
};

export function AgentHealthDot({ health }: { health: AgentHealth }) {
  return <ListTableStatusDot color={HEALTH_COLOR[health]} label={AGENT_HEALTH_LABEL[health]} />;
}

export function AgentPublishDot({ publish }: { publish: AgentPublishState }) {
  return <ListTableStatusDot color={PUBLISH_COLOR[publish]} label={AGENT_PUBLISH_LABEL[publish]} />;
}

/** “托管 Agent · DSH” */
export function agentTypeLabel(agent: Pick<AgentRecord, "kind" | "framework">) {
  return [AGENT_KINDS[agent.kind].label, frameworkLabel(agent.kind, agent.framework)].filter(Boolean).join(" · ");
}

export const KIND_BADGE_CLASS: Record<AgentKindMeta["color"], string> = {
  blue: "bg-[#e8f0ff] text-[#184ff2]",
  indigo: "bg-[#e4e7fb] text-[#33399b]",
  green: "bg-[#e1f5e6] text-[#1b7038]",
  purple: "bg-[#f1eaff] text-[#6b3fd4]",
  teal: "bg-[#dff6f5] text-[#0b7378]",
  pink: "bg-[#ffe9f3] text-[#b8246c]",
  amber: "bg-[#fff1d6] text-[#8f5300]",
  orange: "bg-[#ffece0] text-[#a33d00]",
  gray: "bg-[color:var(--color-fill-2)] text-[#5b6478]",
};

/** Claw 用品牌图标，其他类别各用一个线性图标。 */
const KIND_ICON: Record<Exclude<AgentKind, "claw">, LucideIcon> = {
  team: UsersRound,
  multi: Network,
  workflow: Workflow,
  hosted: CloudCog,
  "local-cli": SquareTerminal,
  a2a: Link2,
  api: Braces,
  legacy: Bot,
};

/** 类别图标，底色和类型徽标一致。 */
export function AgentKindIcon({ kind, size = 40 }: { kind: AgentKind; size?: number }) {
  const Icon = kind === "claw" ? undefined : KIND_ICON[kind];
  const inner = Math.round(size * (Icon ? 0.55 : 0.75));
  return (
    <span
      aria-hidden
      className={cn("flex shrink-0 items-center justify-center", KIND_BADGE_CLASS[AGENT_KINDS[kind].color])}
      style={{ width: size, height: size, borderRadius: Math.max(4, Math.round(size * 0.2)) }}
    >
      {Icon ? <Icon size={inner} strokeWidth={1.75} /> : <Image src={MY_CLAW_BRAND_ICON_SRC} alt="" width={inner} height={inner} loading="eager" className="object-contain" />}
    </span>
  );
}

/** 类型徽标：颜色分类别，框架写在后面。 */
export function AgentKindBadge({ agent }: { agent: Pick<AgentRecord, "kind" | "framework"> }) {
  const { label, color } = AGENT_KINDS[agent.kind];
  const framework = frameworkLabel(agent.kind, agent.framework);

  return (
    <Tag bordered={false} className={cn("rounded-[4px] font-medium", KIND_BADGE_CLASS[color])}>
      {label}
      {framework ? <span className="ml-1.5 border-l border-current/30 pl-1.5 font-normal">{framework}</span> : null}
    </Tag>
  );
}

export function AgentNameLink({ agent }: { agent: AgentRecord }) {
  return (
    <Link href={agent.href} className={LIST_TABLE_NAME_LINK_CLASSNAME}>
      {agent.name}
    </Link>
  );
}

/** 选一个 Agent。可以当表单控件用。 */
export function AgentSelect({
  value,
  onChange,
  agents = agentRecords,
  placeholder = "请选择智能体",
  allowClear,
  style,
}: {
  value?: string;
  onChange?: (value: string | undefined) => void;
  agents?: AgentRecord[];
  placeholder?: string;
  allowClear?: boolean;
  style?: CSSProperties;
}) {
  return (
    <Select
      value={value}
      onChange={onChange}
      placeholder={placeholder}
      allowClear={allowClear}
      showSearch
      filterOption={(input, option) =>
        (agents.find((agent) => agent.id === (option as ReactElement<{ value?: string }>).props.value)?.name ?? "")
          .toLowerCase()
          .includes(input.toLowerCase())
      }
      style={style}
    >
      {agents.map((agent) => (
        <Select.Option key={agent.id} value={agent.id}>
          {agent.name}
          <span className="ml-2 text-[12px] text-[color:var(--color-text-3)]">{agentTypeLabel(agent)}</span>
        </Select.Option>
      ))}
    </Select>
  );
}
