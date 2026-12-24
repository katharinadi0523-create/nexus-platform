"use client";

import { HostedConfigForm } from "@/components/agentos/agents/hosted-config-form";
import { TeamConfigForm } from "@/components/agentos/agents/team-config-form";
import { PageHeader } from "@/components/agentos/shared/page-header";
import { PageLevelEmpty } from "@/components/aiux/components/PageLevelEmpty";
import { useAgent } from "@/lib/agentos/agent-store";

/** Team Agent 和托管智能体各自的配置。名称、描述、密级在新建弹窗里填，之后在详情页改。 */
export function AgentConfigPage({ id }: { id: string }) {
  const { agent, detail } = useAgent(id);
  // 刷新页面时要等本地数据读出来，用更新时间做 key 重新填一次
  if (agent && detail?.team) return <TeamConfigForm key={agent.updatedAt} agent={agent} team={detail.team} />;
  if (agent?.kind === "hosted" && detail) return <HostedConfigForm key={agent.updatedAt} agent={agent} detail={detail} />;
  return (
    <div className="flex h-full flex-col bg-[color:var(--color-bg-2)]">
      <PageHeader title="配置智能体" backHref="/agents" />
      <PageLevelEmpty description="没有找到这个智能体，可能已经被删除" />
    </div>
  );
}
