"use client";

import { useMemo } from "react";
import { AGENT_KINDS, agentSource, frameworkLabel, type AgentKind, type AgentSource } from "@/lib/agentos/agent-kinds";
import { useAgents } from "@/lib/agentos/agent-store";
import { useMyDevices } from "@/lib/agentos/my-devices";
import { MY_CLAW_BRAND_NAME } from "@/lib/mock/my-claw/branding";
import { agentDetails } from "@/lib/mock/agentos/agent-details";
import { LEAD_CLAW_ID } from "./work-types";

/** 使用端里能聊、能派任务的 Agent。 */
export interface WorkAgent {
  id: string;
  name: string;
  kind: AgentKind | "personal" | "orchestrator";
  /** 框架或类型，不在平台上运行的加上位置，如“DSH · MacBook Pro”；离线时写在最后 */
  note: string;
  /** 在哪里运行：平台、外部服务，或某台机器 */
  location: string;
  description?: string;
  online: boolean;
  /** 在本人电脑上运行，只接本人派的任务 */
  onMyDevice?: boolean;
  /** 在选择列表里归到哪一组 */
  group: "我的" | "已发布";
}

export const PERSONAL_CLAW: WorkAgent = {
  id: LEAD_CLAW_ID,
  name: MY_CLAW_BRAND_NAME,
  kind: "personal",
  note: "个人 Claw",
  location: "平台",
  description: "日常办公助手，也可以替你把活派给其他智能体",
  online: true,
  group: "我的",
};

/** Team Agent 的主智能体。平台默认提供，不用配置，也不出现在选择列表里。 */
export const ORCHESTRATOR: WorkAgent = {
  id: "orchestrator",
  name: "主智能体",
  kind: "orchestrator",
  note: "平台默认，不用配置",
  location: "平台",
  description: "按分工派任务，汇总结果",
  online: true,
  group: "我的",
};

function noteFor(type: string, location: string, online: boolean) {
  return [type, ...(location === "平台" ? [] : [location]), ...(online ? [] : ["离线"])].join(" · ");
}

/**
 * 本人的 Claw、本人电脑上的 Agent，加上已发布的 Agent。
 * Team Agent 不在这里，它是用来新建项目的。
 * 别人电脑上的 Agent 只接主人自己的任务，发布后才会出现在这里。
 */
export function useWorkAgents(): WorkAgent[] {
  const agents = useAgents();
  const devices = useMyDevices();
  return useMemo(
    () => [
      PERSONAL_CLAW,
      ...devices.flatMap((device) =>
        device.agents.map<WorkAgent>((agent) => ({
          id: agent.id,
          name: agent.name,
          kind: "local-cli",
          note: noteFor(frameworkLabel("local-cli", agent.framework) ?? agent.framework, device.name, device.online),
          location: device.name,
          online: device.online,
          onMyDevice: true,
          group: "我的",
        })),
      ),
      ...agents
        .filter((agent) => agent.publish === "published" && agent.kind !== "legacy" && agent.kind !== "team")
        .map<WorkAgent>((agent) => {
          const online = agent.health === "running" || agent.health === "abnormal";
          return {
            id: agent.id,
            name: agent.name,
            kind: agent.kind,
            note: noteFor(AGENT_KINDS[agent.kind].label, agent.location, online),
            location: agent.location,
            description: agentDetails[agent.id]?.description ?? agent.description,
            online,
            group: "已发布",
          };
        }),
    ],
    [agents, devices],
  );
}

export function findWorkAgent(agents: WorkAgent[], id: string): WorkAgent {
  if (id === ORCHESTRATOR.id) return ORCHESTRATOR;
  return agents.find((agent) => agent.id === id) ?? { ...PERSONAL_CLAW, id, name: "已下架的智能体", note: "不可用", location: "", description: undefined, online: false };
}

/** 平台上做的，还是纳管进来的。已下架的没有来源。 */
export function workAgentSource(agent: WorkAgent): AgentSource | undefined {
  if (!agent.location) return undefined;
  return agent.kind === "personal" || agent.kind === "orchestrator" ? "platform" : agentSource(agent.kind);
}

/** 记录里的叫法。在本人电脑上运行的写明是哪台电脑，它动的是那台电脑上的文件。 */
export function nameWithDevice(agent: WorkAgent) {
  return agent.onMyDevice ? `${agent.name} · ${agent.location}` : agent.name;
}

/** 名称能不能用。@ 按名称找 Agent，所以不能重名，也不能带 @。 */
export function agentNameError(name: string, others: WorkAgent[]) {
  const value = name.trim();
  if (!value) return "请输入名称";
  if (value.includes("@")) return "名称里不能有 @";
  if (others.some((agent) => agent.name.toLowerCase() === value.toLowerCase())) return `已经有叫“${value}”的智能体，换一个名称`;
  return undefined;
}

/** 接入时的默认名称。序号紧跟在后面，免得“@DSH 助手 2 个文件”被认成 2 号。 */
export function defaultAgentName(framework: string, agents: WorkAgent[]) {
  const base = `${framework} 助手`;
  let name = base;
  for (let index = 2; agentNameError(name, agents); index += 1) name = `${base}${index}`;
  return name;
}

/** 按“@名字”找出这段话点名了谁。长名字优先，避免“DSH 助手2”截到“DSH 助手”。 */
export function mentionedAgents(text: string, agents: WorkAgent[]) {
  const byLength = [...agents].sort((a, b) => b.name.length - a.name.length);
  const found: WorkAgent[] = [];
  let rest = text;
  for (const agent of byLength) {
    if (!rest.includes(`@${agent.name}`)) continue;
    found.push(agent);
    rest = rest.split(`@${agent.name}`).join(" ");
  }
  return { mentioned: found.sort((a, b) => text.indexOf(`@${a.name}`) - text.indexOf(`@${b.name}`)), rest: rest.replace(/\s+/g, " ").trim() };
}
