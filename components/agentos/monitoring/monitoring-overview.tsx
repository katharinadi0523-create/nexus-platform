"use client";

import { useState } from "react";
import Link from "next/link";
import { Button, Radio } from "@arco-design/web-react";
import { AgentKindBadge, AgentNameLink } from "@/components/agentos/shared/agent-fields";
import { DataTable } from "@/components/agentos/shared/data-table";
import { FieldList } from "@/components/agentos/shared/field-list";
import { MetricRow, SectionCard } from "@/components/agentos/shared/section-card";
import { TrendChart } from "@/components/agentos/shared/trend-chart";
import { ListTableStatusDot, STATUS_DOT_COLOR } from "@/components/aiux/components/ListTableStatusDot";
import { LIST_TABLE_NAME_LINK_CLASSNAME } from "@/components/aiux/patterns/listTableNameLink";
import { globalMessage } from "@/components/aiux/patterns/globalMessage";
import { useAgents } from "@/lib/agentos/agent-store";
import {
  activeMute,
  claimAlerts,
  EXTERNAL_AGENTS,
  FAIL_RATE_TREND,
  HOUR_LABELS,
  OVERHEAD_TREND,
  P95_TREND,
  PLATFORM_AGENTS,
  sortAlerts,
  useMonitoring,
  type AlertRecord,
} from "@/lib/mock/agentos/monitoring";
import { formatFailureRate, SERVICE_MONITORING_OVERVIEW } from "@/lib/mock/service-monitoring";
import { AlertLevelTag } from "./monitoring-fields";

type Scope = "platform" | "external" | "service";

const FAIL_SERIES = [{ name: "会话失败率", color: "#d92d20", data: FAIL_RATE_TREND }];
const LATENCY_SERIES = [
  { name: "端到端 P95", color: "#184ff2", data: P95_TREND },
  { name: "其中平台启动和调度", color: "#e07b00", data: OVERHEAD_TREND },
];
const formatPercentValue = (value: number) => `${value}%`;
const formatSeconds = (value: number) => `${value} 秒`;

const RESOURCES = [
  { label: "CPU", value: 58, limit: 80 },
  { label: "内存", value: 86, limit: 85 },
  { label: "存储", value: 47, limit: 80 },
];

function alertHref(alert: AlertRecord) {
  return `/monitoring/alerts/${alert.id}`;
}

function FiringAlerts({ alerts }: { alerts: AlertRecord[] }) {
  const unclaimed = alerts.filter((alert) => alert.handleState === "todo").length;
  const title =
    alerts.length === 0
      ? "现在没有未恢复的问题"
      : `${alerts.length} 个问题没有恢复${unclaimed > 0 ? `，${unclaimed} 个还没人认领` : "，都有人在处理"}`;

  const handledBy = (alert: AlertRecord) => {
    const mutedUntil = activeMute(alert);
    if (mutedUntil) return `静默到 ${mutedUntil.slice(11)}`;
    return alert.assignee ? `${alert.assignee}处理中` : "待认领";
  };

  return (
    <SectionCard
      title={title}
      extra={
        <Link href="/monitoring?tab=alerts" className="text-[14px] text-[color:rgb(var(--primary-6))]">
          查看全部告警
        </Link>
      }
    >
      {alerts.length > 0 ? (
        <ul className="divide-y divide-[color:var(--yb-border-2)]">
          {alerts.map((alert) => (
            <li key={alert.id} className="flex min-h-12 items-center gap-3 py-2">
              <AlertLevelTag level={alert.level} />
              <div className="min-w-0 flex-1 text-[14px] leading-[22px] text-[color:var(--color-text-3)]">
                <Link href={alertHref(alert)} className={LIST_TABLE_NAME_LINK_CLASSNAME}>
                  {alert.objectName}：{alert.name}
                </Link>
                <div>
                  当前 {alert.value}，已持续 {alert.duration}
                </div>
              </div>
              <span className="shrink-0 text-[14px] text-[color:var(--color-text-3)]">{handledBy(alert)}</span>
              {alert.handleState === "todo" ? (
                <Button
                  size="small"
                  onClick={() => {
                    claimAlerts([alert.id]);
                    globalMessage.ok("认领");
                  }}
                >
                  认领
                </Button>
              ) : null}
            </li>
          ))}
        </ul>
      ) : null}
    </SectionCard>
  );
}

/** 用量条，竖线是告警线。 */
function UsageBar({ label, value, limit }: { label: string; value: number; limit: number }) {
  const over = value > limit;
  return (
    <div>
      <div className="flex justify-between text-[14px] leading-[22px]">
        <span className="text-[color:var(--color-text-2)]">{label}</span>
        <span className="font-semibold text-[color:var(--color-text-1)] tabular-nums">
          {value}%{over ? `，超过告警线 ${limit}%` : ""}
        </span>
      </div>
      <div
        role="meter"
        aria-label={`${label}使用率`}
        aria-valuenow={value}
        aria-valuemin={0}
        aria-valuemax={100}
        className="relative mt-1 h-2 rounded-full bg-[color:var(--color-fill-3)]"
      >
        <span
          className="absolute inset-y-0 left-0 rounded-full"
          style={{ width: `${value}%`, background: over ? "rgb(var(--danger-6))" : "rgb(var(--primary-6))" }}
        />
        <span
          className="absolute -inset-y-1 w-0.5 bg-[color:var(--color-text-2)]"
          style={{ left: `${limit}%` }}
          title={`告警线 ${limit}%`}
        />
      </div>
    </div>
  );
}

export function MonitoringOverview() {
  const agents = useAgents();
  const { alerts } = useMonitoring();
  const [scope, setScope] = useState<Scope>("platform");

  const firing = sortAlerts(alerts.filter((alert) => alert.metricState === "firing" && alert.handleState !== "closed"));
  const agentOf = (id: string) => agents.find((agent) => agent.id === id);
  const alertCell = (name?: string) => {
    const own = firing.filter((alert) => alert.objectName === name);
    return own.length > 0 ? (
      <Link href={alertHref(own[0])} className="text-[color:rgb(var(--danger-6))]">
        {own.length} 条
      </Link>
    ) : (
      "0"
    );
  };
  const platformRows = PLATFORM_AGENTS.flatMap((row) => {
    const agent = agentOf(row.agentId);
    return agent ? [{ ...row, agent }] : [];
  });
  const externalRows = EXTERNAL_AGENTS.flatMap((row) => {
    const agent = agentOf(row.agentId);
    return agent ? [{ ...row, agent }] : [];
  });

  return (
    <div className="flex flex-col gap-4">
      <FiringAlerts alerts={firing} />

      <SectionCard title="服务状态" description="最近 1 小时，和昨天同时段比较。指标每分钟汇总一次，会晚 1 到 2 分钟。">
        <MetricRow
          metrics={[
            { label: "服务可用率", value: "99.56%", note: "低 0.37 个百分点" },
            { label: "会话失败率", value: "3.6%", note: "高 2.1 个百分点" },
            { label: "P95 耗时", value: "9.1 秒", note: "慢 1.2 秒" },
            { label: "运行实例", value: "31 个", note: "进行中的会话 128 个" },
          ]}
        />
      </SectionCard>

      <div className="grid grid-cols-2 gap-4">
        <SectionCard title="会话失败率">
          <TrendChart labels={HOUR_LABELS} series={FAIL_SERIES} formatValue={formatPercentValue} ariaLabel="最近 1 小时的会话失败率" height={200} />
        </SectionCard>
        <SectionCard title="耗时">
          <TrendChart labels={HOUR_LABELS} series={LATENCY_SERIES} formatValue={formatSeconds} ariaLabel="最近 1 小时的端到端耗时和平台启动调度耗时" height={200} />
        </SectionCard>
      </div>

      <SectionCard
        title="监控对象"
        description={
          scope === "external"
            ? "这些智能体跑在平台外面。平台看得到连接和经手的调用，看不到对方机器的实例、CPU 和内存。"
            : undefined
        }
        extra={
          <Radio.Group type="button" className="yb-radio-button-group" value={scope} onChange={setScope}>
            <Radio value="platform">平台运行</Radio>
            <Radio value="external">外部运行</Radio>
            <Radio value="service">已发布的服务</Radio>
          </Radio.Group>
        }
      >
        {scope === "platform" ? (
          <DataTable
            rows={platformRows}
            rowKey={(row) => row.agentId}
            scrollX={1000}
            columns={[
              { title: "智能体", width: 180, render: (_, row) => <AgentNameLink agent={row.agent} /> },
              { title: "类型", width: 160, render: (_, row) => <AgentKindBadge agent={row.agent} /> },
              { title: "可用率", width: 90, render: (_, row) => `${row.availability}%` },
              { title: "失败率", width: 90, render: (_, row) => `${row.failRate}%` },
              { title: "P95 耗时", width: 100, render: (_, row) => `${row.p95} 秒` },
              { title: "运行实例", width: 90, dataIndex: "instances" },
              { title: "CPU", width: 80, render: (_, row) => `${row.cpu}%` },
              { title: "内存", width: 80, render: (_, row) => `${row.memory}%` },
              { title: "未恢复告警", width: 110, render: (_, row) => alertCell(row.agent.name) },
            ]}
          />
        ) : null}
        {scope === "external" ? (
          <DataTable
            rows={externalRows}
            rowKey={(row) => row.agentId}
            scrollX={900}
            columns={[
              { title: "智能体", width: 180, render: (_, row) => <AgentNameLink agent={row.agent} /> },
              { title: "类型", width: 180, render: (_, row) => <AgentKindBadge agent={row.agent} /> },
              {
                title: "连接",
                width: 100,
                render: (_, row) => (
                  <ListTableStatusDot color={row.ok ? STATUS_DOT_COLOR.running : STATUS_DOT_COLOR.failed} label={row.link} />
                ),
              },
              { title: "最近心跳或探测", width: 130, dataIndex: "lastSeen" },
              { title: "失败率", width: 90, render: (_, row) => (row.failRate === undefined ? "—" : `${row.failRate}%`) },
              { title: "P95 耗时", width: 100, render: (_, row) => (row.p95 === undefined ? "—" : `${row.p95} 秒`) },
              { title: "未恢复告警", width: 110, render: (_, row) => alertCell(row.agent.name) },
            ]}
          />
        ) : null}
        {scope === "service" ? (
          <DataTable
            rows={SERVICE_MONITORING_OVERVIEW.services}
            rowKey={(service) => service.id}
            searchPlaceholder="搜索服务名称"
            searchText={(service) => `${service.name} ${service.description}`}
            scrollX={900}
            columns={[
              {
                title: "服务",
                width: 220,
                render: (_, service) => (
                  <Link href={`/service-monitoring/${service.id}`} className={LIST_TABLE_NAME_LINK_CLASSNAME}>
                    {service.name}
                  </Link>
                ),
              },
              { title: "类型", width: 100, dataIndex: "type" },
              { title: "调用方式", width: 120, render: (_, service) => (service.authMethod === "ApiKey" ? "API Key" : "登录会话") },
              { title: "总调用", width: 110, render: (_, service) => service.totalCalls.toLocaleString("zh-CN") },
              { title: "失败调用", width: 110, render: (_, service) => service.failedCalls.toLocaleString("zh-CN") },
              { title: "失败率", width: 100, render: (_, service) => formatFailureRate(service.failureRate) },
            ]}
          />
        ) : null}
      </SectionCard>

      <div className="grid grid-cols-2 gap-4">
        <SectionCard title="计算资源" description="竖线是告警线，只统计平台里运行的部分">
          <div className="flex flex-col gap-4">
            {RESOURCES.map((item) => (
              <UsageBar key={item.label} {...item} />
            ))}
          </div>
        </SectionCard>
        <SectionCard
          title="执行环境与沙箱"
          extra={
            <Link href="/environments?tab=sandboxes" className="text-[14px] text-[color:rgb(var(--primary-6))]">
              查看沙箱实例
            </Link>
          }
        >
          <FieldList
            columns={1}
            fields={[
              { label: "运行中沙箱", value: "42 个，上限 60 个" },
              { label: "启动等待", value: "P95 14 秒，没有排队" },
              { label: "启动失败率", value: "风控数据分析 v7 为 12%，其他环境都低于 1%" },
            ]}
          />
        </SectionCard>
      </div>
    </div>
  );
}
