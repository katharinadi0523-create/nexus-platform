"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Button, Link as ArcoLink } from "@arco-design/web-react";
import { IconPlus } from "@arco-design/web-react/icon";
import { DataTable } from "@/components/agentos/shared/data-table";
import { TableColumnFilterTitle } from "@/components/aiux/components/TableColumnFilterTitle";
import { useAgents } from "@/lib/agentos/agent-store";
import {
  ENVIRONMENT_SOURCE_LABEL,
  isSandboxActive,
  latestReady,
  useEnvironmentState,
  type EnvironmentRecord,
  type OutboundMode,
} from "@/lib/mock/agentos/environments";
import { confirmRemoveEnvironment } from "./environment-actions";
import { ENVIRONMENT_STATUS_LABEL, EnvironmentLink, EnvironmentStatusDot, environmentStatus } from "./environment-fields";

const OUTBOUND_SHORT: Record<OutboundMode, string> = { none: "不能出网", limited: "限制出网", open: "不限制" };

const toOptions = (labels: Record<string, string>) => Object.entries(labels).map(([value, label]) => ({ value, label }));

export function EnvironmentList() {
  const router = useRouter();
  const agents = useAgents();
  const { environments, bindings, sandboxes } = useEnvironmentState();
  const [source, setSource] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);

  const rows = useMemo(
    () => environments.filter((env) => (!source || env.source === source) && (!status || environmentStatus(env) === status)),
    [environments, source, status]
  );
  const agentNames = (env: EnvironmentRecord) =>
    bindings
      .filter((item) => item.environmentId === env.id)
      .map((item) => agents.find((agent) => agent.id === item.agentId)?.name)
      .filter((name): name is string => Boolean(name));
  const effective = (env: EnvironmentRecord) => latestReady(env) ?? env.versions[0];

  return (
    <DataTable
      rows={rows}
      rowKey={(env) => env.id}
      searchPlaceholder="搜索环境名称"
      searchText={(env) => `${env.name} ${env.description}`}
      scrollX={1180}
      actions={
        <Button type="primary" icon={<IconPlus />} onClick={() => router.push("/environments/create")}>
          创建环境
        </Button>
      }
      columns={[
        { title: "名称", width: 160, render: (_, env) => <EnvironmentLink env={env} /> },
        {
          title: (
            <TableColumnFilterTitle title="来源" options={toOptions(ENVIRONMENT_SOURCE_LABEL)} value={source} onChange={setSource} />
          ),
          width: 100,
          render: (_, env) => ENVIRONMENT_SOURCE_LABEL[env.source],
        },
        {
          title: (
            <TableColumnFilterTitle title="状态" options={toOptions(ENVIRONMENT_STATUS_LABEL)} value={status} onChange={setStatus} />
          ),
          width: 110,
          render: (_, env) => <EnvironmentStatusDot env={env} />,
        },
        { title: "当前版本", width: 90, render: (_, env) => (effective(env) ? `v${effective(env).version}` : "—") },
        { title: "规格", width: 110, render: (_, env) => effective(env)?.config.spec ?? "—" },
        {
          title: "出网",
          width: 100,
          render: (_, env) => (effective(env) ? OUTBOUND_SHORT[effective(env).config.outbound] : "—"),
        },
        { title: "关联智能体", width: 116, render: (_, env) => agentNames(env).length },
        {
          title: "活动沙箱",
          width: 100,
         
          render: (_, env) => sandboxes.filter((item) => item.environmentId === env.id && isSandboxActive(item)).length,
        },
        { title: "更新时间", width: 160, dataIndex: "updatedAt" },
        {
          title: "操作",
          width: 150,
          fixed: "right",
          render: (_, env) => (
            <span className="service-manage-actions inline-flex items-center gap-3">
              {env.source === "self-hosted" ? (
                <ArcoLink onClick={() => router.push(`/environments/${env.id}`)}>查看</ArcoLink>
              ) : (
                <ArcoLink onClick={() => router.push(`/environments/create?from=${env.id}`)}>复制</ArcoLink>
              )}
              {env.source === "custom" ? (
                <ArcoLink onClick={() => router.push(`/environments/${env.id}/edit`)}>编辑</ArcoLink>
              ) : null}
              {env.source === "preset" ? null : (
                <ArcoLink status="error" onClick={() => confirmRemoveEnvironment(env, agentNames(env))}>
                  删除
                </ArcoLink>
              )}
            </span>
          ),
        },
      ]}
    />
  );
}
