"use client";

import { useMemo } from "react";
import { Link as ArcoLink, Modal } from "@arco-design/web-react";
import { AgentNameLink } from "@/components/agentos/shared/agent-fields";
import { CopyBlock } from "@/components/agentos/shared/copy-block";
import { DataTable } from "@/components/agentos/shared/data-table";
import { FieldList, type Field } from "@/components/agentos/shared/field-list";
import { MetricRow, SectionCard } from "@/components/agentos/shared/section-card";
import { TrendChart, type TrendSeries } from "@/components/agentos/shared/trend-chart";
import { globalMessage } from "@/components/aiux/patterns/globalMessage";
import {
  disconnectGatewayClient,
  GATEWAY_KEY_TYPE_LABEL,
  GATEWAY_MCP_SNIPPET,
  GATEWAY_TREND_LABELS,
  getTodayCalls,
  listGatewayScopes,
  type GatewayClient,
  type GatewayKey,
} from "@/lib/mock/agentos/resource-gateway";

export function KeyOverviewTab({ gatewayKey }: { gatewayKey: GatewayKey }) {
  const { agent } = gatewayKey;
  const calls = useMemo(() => getTodayCalls(gatewayKey.id), [gatewayKey.id]);
  const series = useMemo<TrendSeries[]>(
    () => [
      { name: "调用次数", color: "#184ff2", data: gatewayKey.calls },
      { name: "失败次数", color: "#ef4444", data: gatewayKey.fails },
    ],
    [gatewayKey.calls, gatewayKey.fails]
  );

  const openScopes = listGatewayScopes(gatewayKey.scopes);
  const fields: Field[] = [
    { label: "类型", value: GATEWAY_KEY_TYPE_LABEL[gatewayKey.type] },
    { label: "Key", value: <span className="font-mono text-[13px]">{gatewayKey.masked}</span> },
    { label: "创建人", value: gatewayKey.owner },
    { label: "最近使用", value: gatewayKey.lastUsedAt },
    ...(agent
      ? [{ label: "所属 Agent", value: <AgentNameLink agent={agent} /> }]
      : [{ label: "创建时间", value: gatewayKey.createdAt }]),
    {
      label: "能用的资源",
      wide: true,
      value: openScopes.length > 0 ? openScopes.map(({ kind, text }) => <div key={kind}>{text}</div>) : "未开放",
    },
  ];

  const confirmDisconnect = (client: GatewayClient) =>
    Modal.confirm({
      title: `确定要断开「${client.source}」吗？`,
      content: "断开后它需要重新连接才能继续调用。要彻底禁止，请停用这个 Key。",
      okText: "断开",
      cancelText: "取消",
      onOk: () => {
        disconnectGatewayClient(gatewayKey.id, client.id);
        globalMessage.ok("断开");
      },
    });

  return (
    <div className="flex flex-col gap-4">
      <SectionCard>
        <MetricRow
          metrics={[
            { label: "今日调用", value: gatewayKey.todayCalls },
            { label: "今日失败", value: gatewayKey.todayFails },
            { label: "在线连接", value: gatewayKey.clients.length },
            { label: "每分钟最多请求数", value: gatewayKey.ratePerMinute },
          ]}
        />
      </SectionCard>
      <SectionCard title="基本信息">
        <FieldList fields={fields} />
      </SectionCard>
      <SectionCard title="在线连接" description="正在用这个 Key 的机器和系统。">
        <DataTable
          rows={gatewayKey.clients}
          rowKey={(row) => row.id}
          scrollX={860}
          columns={[
            { title: "来源", dataIndex: "source", width: 180 },
            { title: "程序", dataIndex: "program", width: 140 },
            {
              title: "最近调用的资源",
              width: 200,
              render: (_: unknown, row: GatewayClient) => calls.find((call) => call.source === row.source)?.resource ?? "—",
            },
            {
              title: "今日调用",
              width: 100,
              render: (_: unknown, row: GatewayClient) => calls.filter((call) => call.source === row.source).length,
            },
            {
              title: "最近活动",
              width: 160,
              render: (_: unknown, row: GatewayClient) => calls.find((call) => call.source === row.source)?.at ?? "—",
            },
            ...(agent
              ? []
              : [
                  {
                    title: "操作",
                    width: 80,
                    fixed: "right" as const,
                    render: (_: unknown, row: GatewayClient) => (
                      <span className="service-manage-actions inline-flex items-center gap-3">
                        <ArcoLink status="error" onClick={() => confirmDisconnect(row)}>
                          断开
                        </ArcoLink>
                      </span>
                    ),
                  },
                ]),
          ]}
        />
      </SectionCard>
      <SectionCard title="近 7 天调用趋势">
        <TrendChart labels={GATEWAY_TREND_LABELS} series={series} ariaLabel={`${gatewayKey.name}近 7 天调用趋势`} />
      </SectionCard>
      <SectionCard title="接入方式" description="加到要接入的 Agent 里，把 Key 放进环境变量 GATEWAY_KEY。">
        <CopyBlock text={GATEWAY_MCP_SNIPPET} label="接入配置" />
      </SectionCard>
    </div>
  );
}
