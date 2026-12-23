"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Alert, Button } from "@arco-design/web-react";
import { CopyBlock } from "@/components/agentos/shared/copy-block";
import { FieldList } from "@/components/agentos/shared/field-list";
import { PageHeader } from "@/components/agentos/shared/page-header";
import { SectionCard } from "@/components/agentos/shared/section-card";
import { PageLevelEmpty } from "@/components/aiux/components/PageLevelEmpty";
import { useAgents } from "@/lib/agentos/agent-store";
import {
  ENVIRONMENT_SOURCE_LABEL,
  isSandboxActive,
  latestReady,
  OUTBOUND_LABEL,
  splitLines,
  useEnvironment,
  useEnvironmentState,
  type EnvironmentRecord,
} from "@/lib/mock/agentos/environments";
import { confirmRemoveEnvironment } from "./environment-actions";
import { EnvironmentAgents } from "./environment-agents";
import { EnvironmentStatusDot } from "./environment-fields";
import { EnvironmentVersions } from "./environment-versions";
import { SandboxList } from "./sandbox-list";

const LIST_PATH = "/environments";

const joinOrDash = (items: string[]) => (items.length > 0 ? items.join("、") : undefined);

function HostedOverview({ env }: { env: EnvironmentRecord }) {
  const { sandboxes } = useEnvironmentState();
  const host = env.host;
  if (!host) return null;
  const active = sandboxes.filter((item) => item.environmentId === env.id && isSandboxActive(item)).length;

  return (
    <>
      <SectionCard title="集群">
        <FieldList
          fields={[
            { label: "来源", value: ENVIRONMENT_SOURCE_LABEL[env.source] },
            { label: "位置", value: host.location },
            { label: "活动沙箱", value: `${active} 个，最多 ${host.capacity} 个` },
            { label: "最近连接", value: host.lastSeen },
            { label: "描述", value: env.description || undefined, wide: true },
          ]}
        />
      </SectionCard>
      {host.connected ? null : (
        <SectionCard title="连接集群" description="在集群里能运行容器的机器上执行，连上后这里的状态会变成“可用”。">
          <CopyBlock label="连接命令" text={`agentos-runner connect --environment ${env.id} --token <创建时生成的令牌>`} />
        </SectionCard>
      )}
    </>
  );
}

function PlatformOverview({ env }: { env: EnvironmentRecord }) {
  const { images } = useEnvironmentState();
  const current = latestReady(env) ?? env.versions[0];
  const newest = env.versions[0];
  if (!current) return null;
  const { config } = current;
  const outbound =
    config.outbound === "limited" && config.outboundDomains.length === 0
      ? "只能走平台通道"
      : [OUTBOUND_LABEL[config.outbound], joinOrDash(config.outboundDomains)].filter(Boolean).join("：");

  return (
    <>
      {newest.status === "failed" && newest !== current ? (
        <Alert type="warning" content={`v${newest.version} 构建失败，智能体仍在使用之前的版本。原因：${newest.failReason}`} />
      ) : null}
      <SectionCard title={`当前版本 v${current.version}`} description={current.note}>
        <FieldList
          fields={[
            { label: "来源", value: ENVIRONMENT_SOURCE_LABEL[env.source] },
            { label: "镜像", value: images.find((image) => image.id === config.imageId)?.name },
            { label: "规格", value: config.spec },
            { label: "存储", value: config.storage },
            { label: "空闲回收", value: `${config.idleMinutes} 分钟` },
            { label: "最长运行", value: `${config.maxHours} 小时` },
            { label: "描述", value: env.description || undefined, wide: true },
          ]}
        />
      </SectionCard>
      <SectionCard title="网络">
        <FieldList
          columns={1}
          fields={[
            { label: "构建时", value: config.buildDomains.length > 0 ? joinOrDash(config.buildDomains) : "不能出网" },
            { label: "运行时", value: outbound },
          ]}
        />
      </SectionCard>
      <SectionCard title="构建内容">
        <FieldList
          columns={1}
          labelWidth={112}
          fields={[
            { label: "Python 依赖包", value: joinOrDash(splitLines(config.pythonPackages)) },
            { label: "Node.js 依赖包", value: joinOrDash(splitLines(config.nodePackages)) },
            {
              label: "构建脚本",
              value: config.buildScript ? <pre className="font-mono text-[13px] whitespace-pre-wrap">{config.buildScript}</pre> : undefined,
            },
            { label: "环境变量", value: joinOrDash(config.variables.map((item) => `${item.key}=${item.value}`)) },
          ]}
        />
      </SectionCard>
    </>
  );
}

export function EnvironmentDetailPage({ id }: { id: string }) {
  const router = useRouter();
  const requested = useSearchParams().get("tab");
  const agents = useAgents();
  const env = useEnvironment(id);
  const { bindings } = useEnvironmentState();

  if (!env) {
    return (
      <div className="flex h-full flex-col bg-[color:var(--color-bg-2)]">
        <PageHeader title="执行环境" backHref={LIST_PATH} />
        <PageLevelEmpty description="没有找到这个环境，可能已经被删除" />
      </div>
    );
  }

  const tabs = [
    { key: "overview", title: "概览" },
    ...(env.source === "self-hosted" ? [] : [{ key: "versions", title: "版本和构建" }]),
    { key: "agents", title: "关联智能体" },
    { key: "sandboxes", title: "沙箱实例" },
  ];
  const tab = tabs.find((item) => item.key === requested)?.key ?? "overview";
  const agentNames = bindings
    .filter((item) => item.environmentId === env.id)
    .map((item) => agents.find((agent) => agent.id === item.agentId)?.name)
    .filter((name): name is string => Boolean(name));

  return (
    <div className="flex h-full min-h-0 flex-col bg-[color:var(--color-bg-2)]">
      <PageHeader
        title={env.name}
        status={<EnvironmentStatusDot env={env} />}
        backHref={LIST_PATH}
        tabs={tabs}
        activeTab={tab}
        onTabChange={(key) => router.replace(`${LIST_PATH}/${env.id}?tab=${key}`)}
        extra={
          <>
            {env.source === "preset" ? null : (
              <Button type="secondary" onClick={() => confirmRemoveEnvironment(env, agentNames, () => router.push(LIST_PATH))}>
                删除
              </Button>
            )}
            {env.source === "self-hosted" ? null : (
              <Button
                type={env.source === "preset" ? "primary" : "secondary"}
                onClick={() => router.push(`${LIST_PATH}/create?from=${env.id}`)}
              >
                {env.source === "preset" ? "复制为自定义环境" : "复制"}
              </Button>
            )}
            {env.source === "custom" ? (
              <Button type="primary" onClick={() => router.push(`${LIST_PATH}/${env.id}/edit`)}>
                编辑
              </Button>
            ) : null}
          </>
        }
      />
      <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-auto p-6">
        {tab === "overview" ? env.host ? <HostedOverview env={env} /> : <PlatformOverview env={env} /> : null}
        {tab === "versions" ? <EnvironmentVersions env={env} /> : null}
        {tab === "agents" ? <EnvironmentAgents env={env} /> : null}
        {tab === "sandboxes" ? <SandboxList environmentId={env.id} /> : null}
      </div>
    </div>
  );
}
