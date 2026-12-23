"use client";

import { useState } from "react";
import Link from "next/link";
import { Alert, Button, Form, InputNumber, Radio, Select } from "@arco-design/web-react";
import { AgentKindBadge, AgentNameLink } from "@/components/agentos/shared/agent-fields";
import { DataTable } from "@/components/agentos/shared/data-table";
import { FieldList } from "@/components/agentos/shared/field-list";
import { FormDrawer } from "@/components/agentos/shared/form-drawer";
import { PageHeader } from "@/components/agentos/shared/page-header";
import { MetricRow, SectionCard } from "@/components/agentos/shared/section-card";
import { TrendChart } from "@/components/agentos/shared/trend-chart";
import { PageLevelEmpty } from "@/components/aiux/components/PageLevelEmpty";
import { globalMessage } from "@/components/aiux/patterns/globalMessage";
import { useAgents } from "@/lib/agentos/agent-store";
import { findModelProvider, MODEL_KIND_LABEL, updateModelConnection, useModelConnections, type ModelConnection } from "@/lib/mock/agentos/model-connections";
import { agentsUsing, getServiceStats, routesUsing, saveModelAccess, SERVICE_HOURS, useModelAccess, useModelRoutes, type ModelAccess } from "@/lib/mock/agentos/model-routes";
import { useCredentialVault } from "@/lib/mock/credential-vault";
import { ModelConnectionDrawer } from "./model-connection-drawer";
import { ServiceHealthDot } from "./model-fields";

const LIST_PATH = "/model-connections";
const LINK = "text-[color:rgb(var(--primary-6))] no-underline";
const percent = (value: number) => `${value}%`;
const seconds = (value: number) => `${value} 秒`;

function ServiceStatus({ connection }: { connection: ModelConnection }) {
  const stats = getServiceStats(connection);
  return (
    <SectionCard title="服务状态" description="最近 24 小时，按智能体的真实调用统计。" extra={<Link href="/monitoring?tab=rules" className={LINK}>设置告警</Link>}>
      {connection.failReason ? <Alert className="mb-4" type="error" content={connection.failReason} /> : null}
      {stats.health === "unknown" ? (
        <p className="text-[14px] leading-[22px] text-[color:var(--color-text-3)]">还没有智能体调用过它。</p>
      ) : (
        <>
          <MetricRow
            metrics={[
              { label: "调用次数", value: stats.calls.toLocaleString("zh-CN") },
              { label: "成功率", value: stats.successRate === undefined ? "—" : percent(stats.successRate), note: stats.health === "down" ? "从 06:00 起全部失败" : undefined },
              { label: "平均耗时", value: stats.latency === undefined ? "—" : seconds(stats.latency), note: stats.p95 ? `P95 ${seconds(stats.p95)}` : undefined },
              { label: "被限流", value: `${stats.rateLimited} 次` },
            ]}
          />
          <div className="mt-6 grid grid-cols-2 gap-6">
            <TrendChart labels={SERVICE_HOURS} series={[{ name: "成功率", color: "#184ff2", data: stats.successTrend }]} formatValue={percent} ariaLabel="最近 24 小时的成功率" height={180} />
            <TrendChart labels={SERVICE_HOURS} series={[{ name: "平均耗时", color: "#0b9aa0", data: stats.latencyTrend }]} formatValue={seconds} ariaLabel="最近 24 小时的平均耗时" height={180} />
          </div>
        </>
      )}
    </SectionCard>
  );
}

function AccessDrawer({ connection, access, inUse, visible, onClose }: { connection: ModelConnection; access: ModelAccess; inUse: string[]; visible: boolean; onClose: () => void }) {
  const [form] = Form.useForm<ModelAccess>();
  const agents = useAgents();
  const scope: ModelAccess["scope"] = Form.useWatch("scope", form) ?? access.scope;
  const picked: string[] = Form.useWatch("agentIds", form) ?? access.agentIds;
  const cut = scope === "some" ? agents.filter((agent) => inUse.includes(agent.id) && !picked.includes(agent.id)) : [];

  return (
    <FormDrawer<ModelAccess>
      title="设置调用权限"
      visible={visible}
      form={form}
      initialValues={{ ...access, agentIds: access.scope === "all" ? inUse : access.agentIds }}
      okText="保存"
      onClose={onClose}
      onSubmit={(values) => {
        saveModelAccess(connection.id, { scope: values.scope, agentIds: values.scope === "some" ? values.agentIds : [], requestsPerMinute: values.requestsPerMinute });
        globalMessage.ok("保存");
      }}
    >
      <Form.Item label="谁能调用" field="scope">
        <Radio.Group>
          <Radio value="all">空间里的全部智能体</Radio>
          <Radio value="some">只有选中的智能体</Radio>
        </Radio.Group>
      </Form.Item>
      {scope === "some" ? (
        <Form.Item label="智能体" field="agentIds" rules={[{ required: true, type: "array", minLength: 1, message: "请至少选一个智能体" }]}>
          <Select mode="multiple" placeholder="请选择智能体" allowClear options={agents.filter((agent) => agent.kind !== "team").map((agent) => ({ value: agent.id, label: agent.name }))} />
        </Form.Item>
      ) : null}
      {cut.length ? <Alert className="mb-4" type="warning" content={`${cut.map((agent) => agent.name).join("、")} 正在使用，保存后它们的调用会被拒绝。`} /> : null}
      <Form.Item label="每分钟最多请求" field="requestsPerMinute" extra="所有智能体加起来算，不填就不限。Token 和费用上限在资源配额里设。">
        <InputNumber min={1} suffix="次" placeholder="不限" style={{ width: 208 }} />
      </Form.Item>
    </FormDrawer>
  );
}

/** 一个模型服务：状态、配置、谁能用、谁在用。 */
export function ModelServiceDetail({ id }: { id: string }) {
  const connection = useModelConnections().find((item) => item.id === id);
  const routes = useModelRoutes();
  const access = useModelAccess(id);
  const agents = useAgents();
  const { credentials } = useCredentialVault();
  const [drawer, setDrawer] = useState<"edit" | "access">();

  if (!connection) {
    return (
      <div className="flex h-full flex-col bg-[color:var(--color-bg-2)]">
        <PageHeader title="模型服务" backHref={LIST_PATH} />
        <PageLevelEmpty description="没有找到这个模型服务，可能已经被删除" />
      </div>
    );
  }

  const inUse = agentsUsing(connection, routes);
  const usedRoutes = routesUsing(routes, id);
  const rows = agents.filter((agent) => inUse.includes(agent.id));

  return (
    <div className="flex h-full min-h-0 flex-col bg-[color:var(--color-bg-2)]">
      <PageHeader title={connection.name} status={<ServiceHealthDot health={getServiceStats(connection).health} />} backHref={LIST_PATH} />
      <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-auto p-6">
        <ServiceStatus connection={connection} />
        <SectionCard
          title="基本信息"
          extra={
            <Button type="secondary" onClick={() => setDrawer("edit")}>
              编辑
            </Button>
          }
        >
          <FieldList
            fields={[
              { label: "服务商", value: findModelProvider(connection.providerId)?.name },
              { label: "Base URL", value: connection.baseUrl },
              { label: "凭证", value: credentials.find((item) => item.id === connection.credentialId)?.name },
              { label: "超时", value: `${connection.timeoutSec} 秒` },
              { label: "模型", value: connection.models.map((item) => `${item.modelId}（${MODEL_KIND_LABEL[item.kind]}）`).join("、"), wide: true },
            ]}
          />
        </SectionCard>
        <SectionCard
          title="调用权限"
          extra={
            <Button type="secondary" onClick={() => setDrawer("access")}>
              设置
            </Button>
          }
        >
          <FieldList
            fields={[
              { label: "谁能调用", value: access.scope === "all" ? "空间里的全部智能体" : `选中的 ${access.agentIds.length} 个智能体` },
              { label: "每分钟请求", value: access.requestsPerMinute ? `最多 ${access.requestsPerMinute} 次` : "不限" },
              ...(access.scope === "some" ? [{ label: "智能体", value: agents.filter((agent) => access.agentIds.includes(agent.id)).map((agent) => agent.name).join("、"), wide: true }] : []),
            ]}
          />
        </SectionCard>
        <SectionCard title="正在使用的智能体">
          <DataTable
            rows={rows}
            rowKey={(agent) => agent.id}
            scrollX={640}
            columns={[
              { title: "智能体", width: 200, render: (_, agent) => <AgentNameLink agent={agent} /> },
              { title: "类型", width: 160, render: (_, agent) => <AgentKindBadge agent={agent} /> },
              {
                title: "怎么用到的",
                width: 220,
                render: (_, agent) => {
                  const names = usedRoutes.filter((route) => route.agentIds.includes(agent.id)).map((route) => `路由「${route.name}」`);
                  return [...(connection.usedByAgentIds.includes(agent.id) ? ["直接调用"] : []), ...names].join("、");
                },
              },
            ]}
          />
        </SectionCard>
      </div>
      <ModelConnectionDrawer
        visible={drawer === "edit"}
        record={connection}
        onClose={() => setDrawer(undefined)}
        onSubmit={(input) => {
          updateModelConnection(id, input);
          globalMessage.ok("保存");
        }}
      />
      <AccessDrawer connection={connection} access={access} inUse={inUse} visible={drawer === "access"} onClose={() => setDrawer(undefined)} />
    </div>
  );
}
