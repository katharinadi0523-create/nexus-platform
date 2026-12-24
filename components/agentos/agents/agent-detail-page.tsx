"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Button } from "@arco-design/web-react";
import { AgentConnectionTab } from "@/components/agentos/agents/agent-connection-tab";
import { AgentDebugTab } from "@/components/agentos/agents/agent-debug-tab";
import { AgentOverviewTab } from "@/components/agentos/agents/agent-overview-tab";
import { AgentRunsTab } from "@/components/agentos/agents/agent-runs-tab";
import { confirmRemove, releaseHref } from "@/components/agentos/agents/agent-actions";
import { TeamTrial } from "@/components/agentos/agents/team-trial";
import { AgentHealthDot } from "@/components/agentos/shared/agent-fields";
import { AgentSecurityPanel } from "@/components/agentos/security/agent-security-panel";
import { PageHeader } from "@/components/agentos/shared/page-header";
import { PageLevelEmpty } from "@/components/aiux/components/PageLevelEmpty";
import { AGENT_KINDS, agentConfigHref } from "@/lib/agentos/agent-kinds";
import { useAgent } from "@/lib/agentos/agent-store";
import { isUnconfigured } from "@/lib/mock/agentos/agent-details";

const LIST_PATH = "/agents";

export function AgentDetailPage({ id }: { id: string }) {
  const router = useRouter();
  const requestedTab = useSearchParams().get("tab");
  const { agent, detail } = useAgent(id);

  if (!agent || !detail) {
    return (
      <div className="flex h-full flex-col bg-[color:var(--color-bg-2)]">
        <PageHeader title="智能体" backHref={LIST_PATH} />
        <PageLevelEmpty description="没有找到这个智能体，可能已经被删除" />
      </div>
    );
  }

  const connected = AGENT_KINDS[agent.kind].entry === "connect";
  const tabs = [
    { key: "overview", title: "概览与配置" },
    { key: "debug", title: "调试" },
    { key: "runs", title: "运行记录" },
    // 本机和外部 Agent 的操作确认在它们自己那边配置，平台不改
    ...(agent.kind === "hosted" ? [{ key: "security", title: "安全" }] : []),
    ...(detail.connection ? [{ key: "connection", title: "接入与凭证" }] : []),
  ];
  const tab = tabs.some((item) => item.key === requestedTab) ? requestedTab : "overview";

  return (
    <div className="flex h-full min-h-0 flex-col bg-[color:var(--color-bg-2)]">
      <PageHeader
        title={agent.name}
        status={<AgentHealthDot health={agent.health} />}
        backHref={LIST_PATH}
        tabs={tabs}
        activeTab={tab ?? undefined}
        onTabChange={(key) => router.replace(`${LIST_PATH}/${agent.id}?tab=${key}`)}
        extra={
          <>
            <Button type="secondary" onClick={() => confirmRemove(agent, () => router.push(LIST_PATH))}>
              {connected ? "解除纳管" : "删除"}
            </Button>
            {isUnconfigured(detail, agent.kind) ? (
              <Button type="primary" onClick={() => router.push(agentConfigHref(agent.id))}>
                去配置
              </Button>
            ) : agent.publish === "published" ? (
              <Button type="secondary" onClick={() => router.push(releaseHref(agent))}>
                版本与发布
              </Button>
            ) : (
              <Button type="primary" onClick={() => router.push(releaseHref(agent, true))}>
                {agent.publish === "pending" ? "查看审批" : "发布"}
              </Button>
            )}
          </>
        }
      />
      <div className="min-h-0 flex-1 overflow-auto p-6">
        {tab === "overview" ? <AgentOverviewTab agent={agent} detail={detail} /> : null}
        {tab === "debug" ? detail.team ? <TeamTrial agent={agent} team={detail.team} /> : <AgentDebugTab agent={agent} detail={detail} /> : null}
        {tab === "runs" ? <AgentRunsTab agent={agent} /> : null}
        {tab === "security" ? <AgentSecurityPanel agentId={agent.id} agentName={agent.name} /> : null}
        {tab === "connection" && detail.connection ? (
          <AgentConnectionTab agent={agent} connection={detail.connection} />
        ) : null}
      </div>
    </div>
  );
}
