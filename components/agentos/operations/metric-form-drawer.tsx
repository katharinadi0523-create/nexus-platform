"use client";

import { Form, Input, InputNumber, Radio, Select } from "@arco-design/web-react";
import { FormDrawer } from "@/components/agentos/shared/form-drawer";
import { FORM_FIELD_EXTRA_CLASS } from "@/components/aiux/patterns/formPageLayout";
import { COUNT_LABEL, COUNT_OPTIONS, type EffectMetric } from "@/lib/agentos/effect-metrics";
import type { EffectCountKey } from "@/lib/mock/agentos/operations";

interface MetricFormValues {
  name: string;
  description?: string;
  numerator: EffectCountKey;
  denominator: EffectCountKey;
  better: EffectMetric["better"];
  target: number;
  weight: number;
}

export function MetricFormDrawer({
  visible,
  metric,
  existingNames,
  onSubmit,
  onClose,
}: {
  visible: boolean;
  metric?: EffectMetric;
  existingNames: string[];
  onSubmit: (metric: EffectMetric) => void;
  onClose: () => void;
}) {
  const [form] = Form.useForm<MetricFormValues>();
  const isSeconds = metric?.unit === "seconds";
  const builtIn = Boolean(metric?.builtIn);

  const initialValues: Partial<MetricFormValues> = metric
    ? { ...metric, target: isSeconds ? metric.target : Number((metric.target * 100).toFixed(1)) }
    : { denominator: "sessions", better: "higher", weight: 0 };

  return (
    <FormDrawer<MetricFormValues>
      key={metric?.id ?? "new"}
      title={metric ? "编辑指标" : "创建指标"}
      visible={visible}
      form={form}
      initialValues={initialValues}
      onClose={onClose}
      onSubmit={(values) =>
        onSubmit({
          id: metric?.id ?? `custom-${Date.now()}`,
          unit: metric?.unit ?? "percent",
          builtIn: metric?.builtIn,
          // 内置指标的名称和算法不能改，禁用的字段沿用原值
          name: metric && builtIn ? metric.name : values.name.trim(),
          description: metric && builtIn ? metric.description : (values.description?.trim() ?? ""),
          numerator: metric && builtIn ? metric.numerator : values.numerator,
          denominator: metric && builtIn ? metric.denominator : values.denominator,
          better: metric && builtIn ? metric.better : values.better,
          target: isSeconds ? values.target : values.target / 100,
          weight: values.weight,
        })
      }
    >
      {builtIn ? (
        <p className={`mb-4 ${FORM_FIELD_EXTRA_CLASS}`}>{metric?.name}是内置指标，算法固定，只能改目标和权重。</p>
      ) : (
        <>
          <Form.Item
            label="名称"
            field="name"
            rules={[
              { required: true, message: "请输入名称" },
              {
                validator: (value: string | undefined, callback) =>
                  callback(value && existingNames.includes(value.trim()) ? "已经有同名指标" : undefined),
              },
            ]}
          >
            <Input placeholder="例如：好评覆盖率" maxLength={20} showWordLimit />
          </Form.Item>
          <Form.Item label="含义" field="description">
            <Input.TextArea placeholder="说明这个指标看什么" maxLength={100} showWordLimit autoSize={{ minRows: 2 }} />
          </Form.Item>
          <Form.Item label="分子" field="numerator" rules={[{ required: true, message: "请选择分子" }]}>
            <Select placeholder="请选择">
              {COUNT_OPTIONS.map((key) => (
                <Select.Option key={key} value={key}>
                  {COUNT_LABEL[key]}
                </Select.Option>
              ))}
            </Select>
          </Form.Item>
          <Form.Item
            label="分母"
            field="denominator"
            dependencies={["numerator"]}
            rules={[
              { required: true, message: "请选择分母" },
              {
                validator: (value: EffectCountKey | undefined, callback) =>
                  callback(value && value === form.getFieldValue("numerator") ? "分子和分母不能相同" : undefined),
              },
            ]}
          >
            <Select placeholder="请选择">
              {COUNT_OPTIONS.map((key) => (
                <Select.Option key={key} value={key}>
                  {COUNT_LABEL[key]}
                </Select.Option>
              ))}
            </Select>
          </Form.Item>
          <Form.Item label="方向" field="better" required>
            <Radio.Group>
              <Radio value="higher">越高越好</Radio>
              <Radio value="lower">越低越好</Radio>
            </Radio.Group>
          </Form.Item>
        </>
      )}
      <Form.Item label="目标" field="target" rules={[{ required: true, message: "请输入目标" }]}>
        <InputNumber min={isSeconds ? 1 : 0.1} max={isSeconds ? 86400 : 100} suffix={isSeconds ? "秒" : "%"} placeholder="请输入" />
      </Form.Item>
      <Form.Item
        label="权重"
        field="weight"
        rules={[{ required: true, message: "请输入权重" }]}
        extra={<span className={FORM_FIELD_EXTRA_CLASS}>填 0 只展示、不计入效果分。各项权重不用凑成 100。</span>}
      >
        <InputNumber min={0} max={100} precision={0} />
      </Form.Item>
    </FormDrawer>
  );
}
