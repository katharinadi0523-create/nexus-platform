"use client";

import { useEffect, useMemo } from "react";
import { Alert, Form, Input, InputNumber, Select, Switch } from "@arco-design/web-react";
import { AgentSelect } from "@/components/agentos/shared/agent-fields";
import { FormDrawer } from "@/components/agentos/shared/form-drawer";
import {
  FORM_CTRL_W_160,
  FORM_FIELD_EXTRA_CLASS,
} from "@/components/aiux/patterns/formPageLayout";
import { globalMessage } from "@/components/aiux/patterns/globalMessage";
import {
  ONLINE_FILTER_CONFIG,
  isBlackBoxAgent,
  type OnlineFilterKey,
  type OnlineRule,
} from "@/lib/mock/agentos/evaluation";
import { evaluationActions, useEvaluationState } from "./store";

interface OnlineRuleFormValues {
  name: string;
  agentId: string;
  filterKey: OnlineFilterKey;
  sampleRate: number;
  graderIds: string[];
  enabled: boolean;
}

export function OnlineRuleDrawer({
  editingRule,
  visible,
  onClose,
}: {
  editingRule: OnlineRule | null;
  visible: boolean;
  onClose: () => void;
}) {
  const { graders } = useEvaluationState();
  const [form] = Form.useForm<OnlineRuleFormValues>();
  const defaultAgentId = editingRule?.agentId ?? "hosted-tender";
  const selectedAgentId = Form.useWatch("agentId", form) ?? defaultAgentId;
  const blackBox = useMemo(() => isBlackBoxAgent(selectedAgentId), [selectedAgentId]);

  const initialValues = useMemo<Partial<OnlineRuleFormValues>>(
    () =>
      editingRule
        ? {
            name: editingRule.name,
            agentId: editingRule.agentId,
            filterKey: editingRule.filterKey,
            sampleRate: editingRule.sampleRate,
            graderIds: editingRule.graderIds,
            enabled: editingRule.enabled,
          }
        : {
            name: "",
            agentId: "hosted-tender",
            filterKey: "failed_only",
            sampleRate: 10,
            graderIds: ["g-task-complete", "g-no-forbidden"],
            enabled: true,
          },
    [editingRule]
  );

  useEffect(() => {
    if (!visible || !blackBox) return;
    const current = (form.getFieldValue("graderIds") as string[] | undefined) ?? [];
    const filtered = current.filter((id) => {
      const grader = graders.find((item) => item.id === id);
      return grader ? grader.dimension !== "process" && !grader.requiresTrace : false;
    });
    if (filtered.length !== current.length) {
      form.setFieldValue("graderIds", filtered);
    }
  }, [visible, blackBox, graders, form]);

  const handleSubmit = (values: OnlineRuleFormValues) => {
    evaluationActions.saveOnlineRule(
      {
        name: values.name.trim(),
        agentId: values.agentId,
        filterKey: values.filterKey,
        sampleRate: values.sampleRate,
        graderIds: values.graderIds,
        enabled: Boolean(values.enabled),
      },
      editingRule?.id
    );
    globalMessage.ok(editingRule ? "保存" : "创建");
  };

  return (
    <FormDrawer<OnlineRuleFormValues>
      title={editingRule ? "编辑抽检规则" : "新建抽检规则"}
      visible={visible}
      form={form}
      initialValues={initialValues}
      onSubmit={handleSubmit}
      onClose={onClose}
    >
      <Form.Item
        label="规则名称"
        field="name"
        rules={[{ required: true, message: "请输入规则名称" }]}
      >
        <Input placeholder="例如：标书审查失败会话全量抽检" allowClear />
      </Form.Item>

      <Form.Item
        label="Agent"
        field="agentId"
        rules={[{ required: true, message: "请选择 Agent" }]}
      >
        <AgentSelect />
      </Form.Item>

      <Form.Item
        label="过滤条件"
        field="filterKey"
        rules={[{ required: true, message: "请选择过滤条件" }]}
      >
        <Select placeholder="请选择过滤条件">
          {ONLINE_FILTER_CONFIG.map((item) => (
            <Select.Option key={item.value} value={item.value}>
              {item.label}
            </Select.Option>
          ))}
        </Select>
      </Form.Item>

      <Form.Item
        label="抽样率"
        field="sampleRate"
        rules={[{ required: true, message: "请输入抽样率" }]}
        extra={<span className={FORM_FIELD_EXTRA_CLASS}>范围 0.01%–100%，默认 10%</span>}
      >
        <InputNumber
          min={0.01}
          max={100}
          precision={2}
          step={1}
          suffix="%"
          style={{ width: FORM_CTRL_W_160 }}
        />
      </Form.Item>

      {blackBox ? (
        <div className="mb-4">
          <Alert type="info" content="看不到这个 Agent 的执行过程，只评结果" />
        </div>
      ) : null}

      <Form.Item
        label="评分器"
        field="graderIds"
        rules={[{ required: true, message: "请至少选择一个评分器" }]}
      >
        <Select mode="multiple" placeholder="请选择评分器">
          {graders.map((grader) => {
            const disabled =
              blackBox && (grader.dimension === "process" || Boolean(grader.requiresTrace));
            return (
              <Select.Option key={grader.id} value={grader.id} disabled={disabled}>
                {grader.name}
                {disabled ? "（只评结果）" : ""}
              </Select.Option>
            );
          })}
        </Select>
      </Form.Item>

      <Form.Item label="启用" field="enabled" triggerPropName="checked">
        <Switch />
      </Form.Item>
    </FormDrawer>
  );
}
