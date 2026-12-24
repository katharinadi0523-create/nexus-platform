"use client";

import { useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Button, Dropdown, Link as ArcoLink, Menu, Select } from "@arco-design/web-react";
import { IconLink, IconMore, IconRobotAdd } from "@arco-design/web-react/icon";
import { CreateAgentModal } from "@/components/agentos/agents/create-agent-modal";
import { confirmRemove, releaseHref } from "@/components/agentos/agents/agent-actions";
import { AgentHealthDot, AgentKindBadge, AgentNameLink, AgentPublishDot } from "@/components/agentos/shared/agent-fields";
import { DataTable } from "@/components/agentos/shared/data-table";
import { EntryCard } from "@/components/agentos/shared/entry-card";
import { PageHeader } from "@/components/agentos/shared/page-header";
import { TableEllipsisCell } from "@/components/aiux/components/TableEllipsisCell";
import { AGENT_KINDS, agentConfigHref, type AgentKind } from "@/lib/agentos/agent-kinds";
import { useAgentDetails, useAgents } from "@/lib/agentos/agent-store";
import { isUnconfigured } from "@/lib/mock/agentos/agent-details";
import {
  AGENT_HEALTH_LABEL,
  AGENT_PUBLISH_LABEL,
  type AgentHealth,
  type AgentPublishState,
  type AgentRecord,
} from "@/lib/mock/agentos/agents";

const KIND_FILTERS = (Object.keys(AGENT_KINDS) as AgentKind[]).map((kind) => ({
  value: kind,
  label: AGENT_KINDS[kind].label,
}));
const HEALTH_FILTERS = Object.entries(AGENT_HEALTH_LABEL).map(([value, label]) => ({ value, label }));
const PUBLISH_FILTERS = Object.entries(AGENT_PUBLISH_LABEL).map(([value, label]) => ({ value, label }));

function RowActions({ agent }: { agent: AgentRecord }) {
  const router = useRouter();
  const connected = AGENT_KINDS[agent.kind].entry === "connect";
  const detail = useAgentDetails()[agent.id];
  const unconfigured = detail && isUnconfigured(detail, agent.kind);

  return (
    <span className="service-manage-actions inline-flex items-center gap-3">
      <ArcoLink onClick={() => router.push(unconfigured ? agentConfigHref(agent.id) : agent.href)}>{connected ? "查看" : "配置"}</ArcoLink>
      {agent.publish === "published" ? (
        <ArcoLink onClick={() => router.push(releaseHref(agent))}>下架</ArcoLink>
      ) : (
        <ArcoLink disabled={unconfigured} title={unconfigured ? "配置好以后才能发布" : undefined} onClick={() => router.push(releaseHref(agent, true))}>
          {agent.publish === "pending" ? "审批中" : "发布"}
        </ArcoLink>
      )}
      <Dropdown
        trigger="click"
        position="br"
        droplist={
          <Menu
            onClickMenuItem={(key) => {
              if (key === "runs") {
                router.push(
                  agent.href.startsWith("/agents/")
                    ? `${agent.href}?tab=runs`
                    : `/trace?agent=${encodeURIComponent(agent.name)}`
                );
              }
              if (key === "remove") confirmRemove(agent);
            }}
          >
            <Menu.Item key="runs">运行记录</Menu.Item>
            <Menu.Item key="remove">{connected ? "解除纳管" : "删除"}</Menu.Item>
          </Menu>
        }
      >
        <Button type="text" size="mini" icon={<IconMore />} aria-label={`${agent.name}的更多操作`} />
      </Dropdown>
    </span>
  );
}

export function AgentListPage() {
  const params = useSearchParams();
  const agents = useAgents();
  const [kind, setKind] = useState<AgentKind | undefined>((params.get("kind") as AgentKind | null) ?? undefined);
  const [health, setHealth] = useState<AgentHealth | undefined>();
  const [publish, setPublish] = useState<AgentPublishState | undefined>(
    (params.get("publish") as AgentPublishState | null) ?? undefined
  );
  const [creating, setCreating] = useState(params.has("create"));

  const rows = useMemo(
    () =>
      agents.filter(
        (agent) =>
          (!kind || agent.kind === kind) && (!health || agent.health === health) && (!publish || agent.publish === publish)
      ),
    [agents, kind, health, publish]
  );

  return (
    <div className="flex min-h-full flex-col bg-[color:var(--color-bg-2)]">
      <PageHeader title="智能体" />
      <div className="flex flex-col gap-6 p-6">
        <div className="grid grid-cols-2 gap-4">
          <EntryCard
            tone="solid"
            icon={<IconRobotAdd />}
            title="新建智能体"
            description="在平台里配置，由平台运行"
            onClick={() => setCreating(true)}
          />
          <EntryCard
            tone="soft"
            icon={<IconLink />}
            title="纳管智能体"
            description="把个人电脑、服务器或外部服务上的智能体接进来"
            href="/agents/connect"
          />
        </div>
        <DataTable
          rows={rows}
          rowKey={(agent) => agent.id}
          searchPlaceholder="搜索名称或创建人"
          searchText={(agent) => `${agent.name} ${agent.owner}`}
          scrollX={1080}
          filters={
            <>
              <Select placeholder="全部类型" allowClear value={kind} onChange={setKind} options={KIND_FILTERS} style={{ width: 160 }} />
              <Select placeholder="全部状态" allowClear value={health} onChange={setHealth} options={HEALTH_FILTERS} style={{ width: 120 }} />
              <Select placeholder="全部发布状态" allowClear value={publish} onChange={setPublish} options={PUBLISH_FILTERS} style={{ width: 144 }} />
            </>
          }
          columns={[
            { title: "名称", width: 200, render: (_, agent) => <AgentNameLink agent={agent} /> },
            {
              title: "类型",
              width: 190,
              render: (_, agent) => <AgentKindBadge agent={agent} />,
            },
            {
              title: "运行位置",
              width: 140,
              render: (_, agent) => <TableEllipsisCell tooltip={agent.location}>{agent.location}</TableEllipsisCell>,
            },
            { title: "状态", width: 100, render: (_, agent) => <AgentHealthDot health={agent.health} /> },
            { title: "发布状态", width: 100, render: (_, agent) => <AgentPublishDot publish={agent.publish} /> },
            { title: "创建人", width: 90, dataIndex: "owner" },
            { title: "更新时间", width: 160, dataIndex: "updatedAt" },
            { title: "操作", width: 140, fixed: "right", render: (_, agent) => <RowActions agent={agent} /> },
          ]}
        />
      </div>
      <CreateAgentModal visible={creating} initialKind={params.get("create")} onClose={() => setCreating(false)} />
    </div>
  );
}
