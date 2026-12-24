"use client";

import { useState } from "react";
import { Button, Link as ArcoLink, Modal, Tag, type TableColumnProps } from "@arco-design/web-react";
import { DataTable } from "@/components/agentos/shared/data-table";
import { SectionCard } from "@/components/agentos/shared/section-card";
import { TableEllipsisCell } from "@/components/aiux/components/TableEllipsisCell";
import { globalMessage } from "@/components/aiux/patterns/globalMessage";
import { EFFECT_THRESHOLDS } from "@/lib/agentos/effect-analysis";
import {
  COUNT_LABEL,
  formatMetric,
  removeEffectMetric,
  saveEffectMetric,
  TARGET_SCORE,
  useEffectMetrics,
  type EffectMetric,
} from "@/lib/agentos/effect-metrics";
import { MetricFormDrawer } from "./metric-form-drawer";

const percentText = (value: number) => `${Math.round(value * 100)}`;

export function MetricDefinitionTab() {
  const metrics = useEffectMetrics();
  const [drawer, setDrawer] = useState<{ visible: boolean; metric?: EffectMetric }>({ visible: false });
  const totalWeight = metrics.reduce((sum, metric) => sum + metric.weight, 0);

  const confirmDelete = (metric: EffectMetric) => {
    Modal.confirm({
      title: `确定要删除指标「${metric.name}」吗？`,
      content: "删除后不再展示，效果分会按剩下的指标重新计算。",
      okText: "确定",
      cancelText: "取消",
      onOk: () => {
        removeEffectMetric(metric.id);
        globalMessage.ok("删除");
      },
    });
  };

  const columns: TableColumnProps<EffectMetric>[] = [
    {
      title: "指标",
      width: 170,
      render: (_: unknown, row: EffectMetric) => (
        <span className="flex items-center gap-2 font-medium text-[color:var(--color-text-1)]">
          {row.name}
          {row.builtIn ? null : <Tag size="small">自定义</Tag>}
        </span>
      ),
    },
    {
      title: "含义",
      width: 370,
      render: (_: unknown, row: EffectMetric) => <TableEllipsisCell tooltip={row.description}>{row.description || "—"}</TableEllipsisCell>,
    },
    {
      title: "算法",
      width: 230,
      render: (_: unknown, row: EffectMetric) => `${COUNT_LABEL[row.numerator]} ÷ ${COUNT_LABEL[row.denominator]}`,
    },
    {
      title: "目标",
      width: 100,
      render: (_: unknown, row: EffectMetric) => `${row.better === "higher" ? "≥" : "≤"} ${formatMetric(row, row.target)}`,
    },
    {
      title: "占效果分",
      width: 100,
      render: (_: unknown, row: EffectMetric) =>
        row.weight > 0 && totalWeight > 0 ? `${((row.weight / totalWeight) * 100).toFixed(0)}%` : "不计分",
    },
    {
      title: "操作",
      width: 120,
      fixed: "right",
      render: (_: unknown, row: EffectMetric) => (
        <span className="service-manage-actions inline-flex items-center gap-3">
          <ArcoLink onClick={() => setDrawer({ visible: true, metric: row })}>编辑</ArcoLink>
          {row.builtIn ? null : <ArcoLink onClick={() => confirmDelete(row)}>删除</ArcoLink>}
        </span>
      ),
    },
  ];

  return (
    <>
      <SectionCard title="效果指标">
        <DataTable<EffectMetric>
          rows={metrics}
          columns={columns}
          rowKey={(row) => row.id}
          searchPlaceholder="搜索指标名称"
          searchText={(row) => row.name}
          scrollX={1090}
          actions={
            <Button type="primary" onClick={() => setDrawer({ visible: true })}>
              创建指标
            </Button>
          }
        />
      </SectionCard>
      <SectionCard title="怎么算分、怎么判断异常">
        <ul className="list-disc pl-5 text-[14px] leading-[22px] text-[color:var(--color-text-2)]">
          <li className="mb-1">效果分：每项刚好达到目标得 {TARGET_SCORE} 分，超过目标越多越接近 100 分，没达到按和目标的比例扣分，再按权重平均。</li>
          <li className="mb-1">异常判断：拿智能体近 7 天和它自己之前 21 天比，不和别的智能体比。</li>
          <li className="mb-1">
            比率类指标变差 {percentText(EFFECT_THRESHOLDS.percent.attention)} 个百分点算需关注，
            {percentText(EFFECT_THRESHOLDS.percent.abnormal)} 个百分点算异常。
          </li>
          <li className="mb-1">
            平均耗时和单次会话 Token 数增加 {percentText(EFFECT_THRESHOLDS.relative.attention)}% 算需关注，
            {percentText(EFFECT_THRESHOLDS.relative.abnormal)}% 算异常。
          </li>
          <li>
            日均会话数减少 {percentText(EFFECT_THRESHOLDS.usage.attention)}% 算需关注，
            {percentText(EFFECT_THRESHOLDS.usage.abnormal)}% 算异常。
          </li>
        </ul>
      </SectionCard>
      <MetricFormDrawer
        visible={drawer.visible}
        metric={drawer.metric}
        existingNames={metrics.filter((item) => item.id !== drawer.metric?.id).map((item) => item.name)}
        onSubmit={(metric) => {
          saveEffectMetric(metric);
          globalMessage.ok(drawer.metric ? "保存" : "创建");
        }}
        onClose={() => setDrawer((current) => ({ ...current, visible: false }))}
      />
    </>
  );
}
