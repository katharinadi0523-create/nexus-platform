"use client";

import { useMemo } from "react";
import { Form, Grid, Input, InputNumber, Select } from "@arco-design/web-react";
import { FormDrawer } from "@/components/agentos/shared/form-drawer";
import { TrendChart } from "@/components/agentos/shared/trend-chart";
import { FORM_DRAWER_WIDTH_MD } from "@/components/aiux/patterns/formPageLayout";
import { AGENT_KINDS } from "@/lib/agentos/agent-kinds";
import { useAgents } from "@/lib/agentos/agent-store";
import {
  countHits,
  METRICS,
  NO_DATA_LABEL,
  RULE_TARGET_LABEL,
  useMonitoring,
  WEEK_LABELS,
  weekSeries,
  type AlertRule,
  type MetricKey,
  type RuleInput,
  type RuleTarget,
} from "@/lib/mock/agentos/monitoring";
import type { AgentRecord } from "@/lib/mock/agentos/agents";

const MINUTES = [1, 5, 10, 15, 30].map((value) => ({ value, label: `${value} 分钟` }));
const REPEATS = [
  { value: 30, label: "每 30 分钟" },
  { value: 120, label: "每 2 小时" },
  { value: 0, label: "不重复" },
];
const TARGET_HINT: Partial<Record<RuleTarget, string>> = {
  service: "通过 A2A 或 API 接进来的智能体，跑在平台外面，只能看平台调用它这一段，没有 CPU、内存和实例",
  cli: "跑在平台外面，只能看连接情况。个人电脑关机也会算掉线，建议只选服务器上的",
};

const metricsOf = (target: RuleTarget) => (Object.keys(METRICS) as MetricKey[]).filter((key) => METRICS[key].targets.includes(target));

function matchesTarget(agent: AgentRecord, target: RuleTarget) {
  if (target === "cli") return agent.kind === "local-cli";
  if (target === "service") return agent.kind === "a2a" || agent.kind === "api";
  return target === "platform" && AGENT_KINDS[agent.kind].entry !== "connect";
}

const metricDefaults = (metric: MetricKey): Partial<RuleInput> => ({
  metric,
  warning: METRICS[metric].warning,
  critical: METRICS[metric].critical,
  minSamples: METRICS[metric].sampled ? 10 : undefined,
});

function toInput(rule: AlertRule): RuleInput {
  const { name, target, agentIds, metric, warning, critical, forMinutes, minSamples, recoverMinutes, noData, groupId, repeatMinutes } = rule;
  return { name, target, agentIds, metric, warning, critical, forMinutes, minSamples, recoverMinutes, noData, groupId, repeatMinutes };
}

/** 用过去 7 天的数据看这个阈值会触发几次，免得配完才发现太吵。 */
function RulePreview({ metric, warning, critical }: { metric: MetricKey; warning?: number; critical?: number }) {
  const meta = METRICS[metric];
  const ready = warning !== undefined && critical !== undefined;
  const series = useMemo(
    () => [
      { name: meta.label, color: "#184ff2", data: weekSeries(metric) },
      ...(warning === undefined ? [] : [{ name: "警告线", color: "#e07b00", data: WEEK_LABELS.map(() => warning) }]),
      ...(critical === undefined ? [] : [{ name: "严重线", color: "#d92d20", data: WEEK_LABELS.map(() => critical) }]),
    ],
    [meta.label, metric, warning, critical]
  );
  const formatValue = useMemo(() => (value: number) => (meta.unit === "%" ? `${value}%` : `${value} ${meta.unit}`), [meta.unit]);
  const { total, severe } = ready ? countHits(metric, warning, critical) : { total: 0, severe: 0 };
  const advice = total > 10 ? "次数偏多，建议调整警告线。" : total === 0 ? "可以检查阈值是不是太宽。" : "";

  return (
    <div className="mb-6">
      <TrendChart labels={WEEK_LABELS} series={series} formatValue={formatValue} ariaLabel={`过去 7 天的${meta.label}`} height={200} />
      <p className="mt-2 text-[14px] leading-[22px] text-[color:var(--color-text-2)]" aria-live="polite">
        {ready ? `按这个条件回看过去 7 天，会触发 ${total} 次，其中 ${severe} 次达到严重。${advice}` : "填好两条线后，可以看到过去 7 天会触发几次。"}
      </p>
    </div>
  );
}

export function RuleDrawer({
  visible,
  rule,
  onClose,
  onSubmit,
}: {
  visible: boolean;
  rule?: AlertRule;
  onClose: () => void;
  onSubmit: (input: RuleInput) => void;
}) {
  const agents = useAgents();
  const { groups } = useMonitoring();
  const [form] = Form.useForm<RuleInput>();

  return (
    <FormDrawer<RuleInput>
      title={rule ? "编辑规则" : "创建规则"}
      visible={visible}
      form={form}
      width={FORM_DRAWER_WIDTH_MD}
      initialValues={
        rule
          ? toInput(rule)
          : {
              name: "",
              target: "platform",
              agentIds: [],
              ...metricDefaults("failRate"),
              forMinutes: 5,
              recoverMinutes: 10,
              noData: "keep",
              groupId: groups[0]?.id,
              repeatMinutes: 30,
            }
      }
      onClose={onClose}
      onSubmit={(values) => onSubmit({ ...values, name: values.name.trim(), agentIds: values.agentIds ?? [] })}
    >
      <Form.Item label="名称" field="name" rules={[{ required: true, message: "请输入名称" }]}>
        <Input placeholder="例如：客服智能体失败率过高" maxLength={30} showWordLimit />
      </Form.Item>
      <Form.Item noStyle shouldUpdate>
        {(values: Partial<RuleInput>) => {
          const target = values.target ?? "platform";
          const metric = values.metric ?? metricsOf(target)[0];
          const meta = METRICS[metric];
          const options = agents.filter((agent) => matchesTarget(agent, target));

          return (
            <>
              <Grid.Row gutter={16}>
                <Grid.Col span={12}>
                  <Form.Item label="监控对象" field="target" extra={TARGET_HINT[target]} rules={[{ required: true }]}>
                    <Select
                      options={(Object.keys(RULE_TARGET_LABEL) as RuleTarget[]).map((value) => ({ value, label: RULE_TARGET_LABEL[value] }))}
                      onChange={(next: RuleTarget) => form.setFieldsValue({ agentIds: [], ...metricDefaults(metricsOf(next)[0]) })}
                    />
                  </Form.Item>
                </Grid.Col>
                <Grid.Col span={12}>
                  <Form.Item label="指标" field="metric" rules={[{ required: true }]}>
                    <Select
                      options={metricsOf(target).map((value) => ({ value, label: METRICS[value].label }))}
                      onChange={(next: MetricKey) => form.setFieldsValue(metricDefaults(next))}
                    />
                  </Form.Item>
                </Grid.Col>
              </Grid.Row>
              {options.length > 0 ? (
                <Form.Item label="范围" field="agentIds" extra="不选就是这一类里已发布的全部智能体">
                  <Select
                    mode="multiple"
                    allowClear
                    placeholder="已发布的全部"
                    options={options.map((agent) => ({ value: agent.id, label: agent.name }))}
                  />
                </Form.Item>
              ) : null}
              <Grid.Row gutter={16}>
                <Grid.Col span={12}>
                  <Form.Item label={`警告线（${meta.unit}）`} field="warning" rules={[{ required: true, message: "请输入警告线" }]}>
                    <InputNumber min={0} />
                  </Form.Item>
                </Grid.Col>
                <Grid.Col span={12}>
                  <Form.Item
                    label={`严重线（${meta.unit}）`}
                    field="critical"
                    dependencies={["warning"]}
                    rules={[
                      { required: true, message: "请输入严重线" },
                      {
                        validator: (value, callback) => {
                          const warning = form.getFieldValue("warning") as number | undefined;
                          const wrong =
                            value !== undefined && warning !== undefined && (meta.lowerIsWorse ? value >= warning : value <= warning);
                          callback(wrong ? `严重线要${meta.lowerIsWorse ? "低于" : "高于"}警告线` : undefined);
                        },
                      },
                    ]}
                  >
                    <InputNumber min={0} />
                  </Form.Item>
                </Grid.Col>
              </Grid.Row>
              <RulePreview metric={metric} warning={values.warning} critical={values.critical} />
              {meta.sampled ? (
                <Form.Item
                  label="至少有多少次才判断"
                  field="minSamples"
                  extra="次数太少时不判断，避免跑 1 次失败就算 100%"
                  rules={[{ required: true, message: "请输入次数" }]}
                >
                  <InputNumber min={1} precision={0} suffix="次" />
                </Form.Item>
              ) : null}
            </>
          );
        }}
      </Form.Item>
      <Grid.Row gutter={16}>
        <Grid.Col span={12}>
          <Form.Item label="异常持续多久才触发" field="forMinutes" rules={[{ required: true }]}>
            <Select options={MINUTES} />
          </Form.Item>
        </Grid.Col>
        <Grid.Col span={12}>
          <Form.Item label="正常持续多久算恢复" field="recoverMinutes" rules={[{ required: true }]}>
            <Select options={MINUTES} />
          </Form.Item>
        </Grid.Col>
      </Grid.Row>
      <Form.Item label="没有数据时" field="noData" rules={[{ required: true }]}>
        <Select options={Object.entries(NO_DATA_LABEL).map(([value, label]) => ({ value, label }))} />
      </Form.Item>
      <Grid.Row gutter={16}>
        <Grid.Col span={12}>
          <Form.Item label="通知对象" field="groupId" rules={[{ required: true, message: "请选择通知对象" }]}>
            <Select placeholder="请选择通知对象" options={groups.map((group) => ({ value: group.id, label: group.name }))} />
          </Form.Item>
        </Grid.Col>
        <Grid.Col span={12}>
          <Form.Item label="没恢复时重复通知" field="repeatMinutes" rules={[{ required: true }]}>
            <Select options={REPEATS} />
          </Form.Item>
        </Grid.Col>
      </Grid.Row>
    </FormDrawer>
  );
}
