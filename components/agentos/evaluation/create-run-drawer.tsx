"use client";

import { useEffect, useMemo } from "react";
import { Alert, Checkbox, Form, Input, InputNumber, Radio, Select, Switch } from "@arco-design/web-react";
import { AgentSelect } from "@/components/agentos/shared/agent-fields";
import { FormDrawer } from "@/components/agentos/shared/form-drawer";
import {
  FORM_CTRL_W_160,
  FORM_FIELD_EXTRA_CLASS,
} from "@/components/aiux/patterns/formPageLayout";
import { globalMessage } from "@/components/aiux/patterns/globalMessage";
import {
  GRADER_DIMENSION_CONFIG,
  getAgentVersions,
  isBlackBoxAgent,
  type EvalGrader,
} from "@/lib/mock/agentos/evaluation";
import { evaluationActions, useEvaluationState } from "./store";

interface CreateRunFormValues {
  name: string;
  agentId: string;
  version: string;
  compareVersion?: string;
  datasetId: string;
  graderIds: string[];
  runsPerCase: number;
  releaseGateEnabled: boolean;
  minPassRate?: number;
  gateOnFail?: "warn" | "block";
}

function isGraderDisabledForAgent(grader: EvalGrader, blackBox: boolean): boolean {
  return blackBox && (grader.dimension === "process" || Boolean(grader.requiresTrace));
}

export function CreateRunDrawer({
  visible,
  onClose,
}: {
  visible: boolean;
  onClose: () => void;
}) {
  const { datasets, graders } = useEvaluationState();
  const [form] = Form.useForm<CreateRunFormValues>();

  const defaultAgentId = "hosted-tender";
  const defaultDatasetId = datasets[0]?.id ?? "";
  const defaultGraderIds = useMemo(
    () =>
      graders
        .filter((item) => item.builtin && ["g-task-complete", "g-required-steps", "g-no-forbidden", "g-no-credential-leak"].includes(item.id))
        .map((item) => item.id),
    [graders]
  );

  const initialValues = useMemo<Partial<CreateRunFormValues>>(
    () => ({
      name: "",
      agentId: defaultAgentId,
      version: getAgentVersions(defaultAgentId)[0],
      compareVersion: undefined,
      datasetId: defaultDatasetId,
      graderIds: defaultGraderIds,
      runsPerCase: 3,
      releaseGateEnabled: false,
      minPassRate: 85,
      gateOnFail: "warn",
    }),
    [defaultDatasetId, defaultGraderIds]
  );

  const selectedAgentId = Form.useWatch("agentId", form) ?? defaultAgentId;
  const selectedVersion = Form.useWatch("version", form);
  const releaseGateEnabled = Form.useWatch("releaseGateEnabled", form) ?? false;

  const versions = useMemo(() => getAgentVersions(selectedAgentId), [selectedAgentId]);
  const blackBox = useMemo(() => isBlackBoxAgent(selectedAgentId), [selectedAgentId]);

  useEffect(() => {
    if (!visible) return;
    const currentVersion = form.getFieldValue("version") as string | undefined;
    if (!currentVersion || !versions.includes(currentVersion)) {
      form.setFieldValue("version", versions[0]);
      form.setFieldValue("compareVersion", undefined);
    }
    if (blackBox) {
      const currentGraders = (form.getFieldValue("graderIds") as string[] | undefined) ?? [];
      const filtered = currentGraders.filter((id) => {
        const grader = graders.find((item) => item.id === id);
        return grader ? !isGraderDisabledForAgent(grader, true) : false;
      });
      if (filtered.length !== currentGraders.length) {
        form.setFieldValue("graderIds", filtered);
      }
    }
  }, [visible, selectedAgentId, versions, blackBox, graders, form]);

  const gradersByDimension = useMemo(
    () =>
      GRADER_DIMENSION_CONFIG.map((dim) => ({
        ...dim,
        items: graders.filter((grader) => grader.dimension === dim.value),
      })).filter((group) => group.items.length > 0),
    [graders]
  );

  const handleSubmit = (values: CreateRunFormValues) => {
    const validGraderIds = (values.graderIds ?? []).filter((id) => {
      const grader = graders.find((item) => item.id === id);
      return grader ? !isGraderDisabledForAgent(grader, isBlackBoxAgent(values.agentId)) : false;
    });
    evaluationActions.createRun({
      name: values.name,
      agentId: values.agentId,
      version: values.version,
      compareVersion: values.compareVersion,
      datasetId: values.datasetId,
      graderIds: validGraderIds,
      runsPerCase: values.runsPerCase ?? 3,
      releaseGate: {
        enabled: Boolean(values.releaseGateEnabled),
        minPassRate: values.minPassRate ?? 85,
        onFail: values.gateOnFail ?? "warn",
      },
    });
    globalMessage.ok("创建");
  };

  return (
    <FormDrawer<CreateRunFormValues>
      title="新建评测任务"
      visible={visible}
      form={form}
      initialValues={initialValues}
      onSubmit={handleSubmit}
      onClose={onClose}
    >
      <Form.Item
        label="任务名称"
        field="name"
        rules={[{ required: true, message: "请输入任务名称" }]}
      >
        <Input placeholder="例如：标书审查 v1.4 发布回归" allowClear />
      </Form.Item>

      <Form.Item
        label="Agent"
        field="agentId"
        rules={[{ required: true, message: "请选择 Agent" }]}
      >
        <AgentSelect placeholder="请选择要评测的 Agent" />
      </Form.Item>

      <Form.Item
        label="版本"
        field="version"
        rules={[{ required: true, message: "请选择版本" }]}
      >
        <Select placeholder="请选择版本">
          {versions.map((ver) => (
            <Select.Option key={ver} value={ver}>
              {ver}
            </Select.Option>
          ))}
        </Select>
      </Form.Item>

      <Form.Item
        label="对比版本"
        field="compareVersion"
        extra={<span className={FORM_FIELD_EXTRA_CLASS}>不选则只评测当前版本，选定后将逐条对比变化</span>}
      >
        <Select placeholder="不对比" allowClear>
          {versions
            .filter((ver) => ver !== selectedVersion)
            .map((ver) => (
              <Select.Option key={ver} value={ver}>
                {ver}
              </Select.Option>
            ))}
        </Select>
      </Form.Item>

      <Form.Item
        label="评测集"
        field="datasetId"
        rules={[{ required: true, message: "请选择评测集" }]}
      >
        <Select placeholder="请选择评测集">
          {datasets.map((ds) => (
            <Select.Option key={ds.id} value={ds.id}>
              {ds.name}（{ds.cases.length} 条）
            </Select.Option>
          ))}
        </Select>
      </Form.Item>

      <Form.Item
        label="评分器"
        field="graderIds"
        rules={[
          {
            validator: (value: string[] | undefined, cb) => {
              if (!value || value.length === 0) {
                cb("请至少选择一个评分器");
                return;
              }
              cb();
            },
          },
        ]}
      >
        <GraderSelectorGroups
          groups={gradersByDimension}
          blackBox={blackBox}
        />
      </Form.Item>

      <Form.Item
        label="每条运行次数"
        field="runsPerCase"
        rules={[{ required: true, message: "请填写每条运行次数" }]}
        extra={<span className={FORM_FIELD_EXTRA_CLASS}>同条任务重复运行多次，用于衡量结果稳定性</span>}
      >
        <InputNumber min={1} max={10} precision={0} style={{ width: FORM_CTRL_W_160 }} />
      </Form.Item>

      <Form.Item
        label="发布前必须通过"
        field="releaseGateEnabled"
        triggerPropName="checked"
      >
        <Switch />
      </Form.Item>

      {releaseGateEnabled ? (
        <>
          <Form.Item
            label="最低通过率"
            field="minPassRate"
            rules={[{ required: true, message: "请填写最低通过率" }]}
          >
            <InputNumber
              min={1}
              max={100}
              precision={0}
              suffix="%"
              style={{ width: FORM_CTRL_W_160 }}
            />
          </Form.Item>

          <Form.Item
            label="未达标时"
            field="gateOnFail"
            rules={[{ required: true, message: "请选择未达标时的处理方式" }]}
          >
            <Radio.Group>
              <Radio value="warn">提醒</Radio>
              <Radio value="block">不允许发布</Radio>
            </Radio.Group>
          </Form.Item>
        </>
      ) : null}
    </FormDrawer>
  );
}

function GraderSelectorGroups({
  groups,
  blackBox,
  value = [],
  onChange,
}: {
  groups: {
    value: string;
    label: string;
    note?: string;
    items: EvalGrader[];
  }[];
  blackBox: boolean;
  value?: string[];
  onChange?: (next: string[]) => void;
}) {
  return (
    <div className="flex flex-col gap-3">
      {blackBox ? (
        <Alert
          type="info"
          content="看不到这个 Agent 的执行过程，只评结果"
        />
      ) : null}
      <Checkbox.Group
        value={value}
        onChange={(next) => onChange?.(next as string[])}
        className="flex w-full flex-col gap-3"
      >
        {groups.map((group) => (
          <div
            key={group.value}
            className="rounded-[4px] border border-[color:var(--yb-border-2)] bg-[color:var(--color-bg-2)] p-3"
          >
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <span className="text-[14px] leading-[22px] font-semibold text-[color:var(--color-text-1)]">
                {group.label}
              </span>
              {group.note ? (
                <span className="text-[12px] leading-[18px] text-[color:rgb(var(--danger-6))]">
                  {group.note}
                </span>
              ) : null}
              {blackBox && group.value === "process" ? (
                <span className="text-[12px] leading-[18px] text-[color:var(--color-text-3)]">
                  看不到这个 Agent 的执行过程，只评结果
                </span>
              ) : null}
            </div>
            <div className="flex flex-col gap-2">
              {group.items.map((grader) => {
                const disabled = isGraderDisabledForAgent(grader, blackBox);
                return (
                  <Checkbox key={grader.id} value={grader.id} disabled={disabled}>
                    <span className={disabled ? "text-[color:var(--color-text-4)]" : "text-[color:var(--color-text-1)]"}>
                      {grader.name}
                    </span>
                    {disabled ? (
                      <span className="ml-2 text-[12px] text-[color:var(--color-text-4)]">
                        看不到这个 Agent 的执行过程，只评结果
                      </span>
                    ) : null}
                  </Checkbox>
                );
              })}
            </div>
          </div>
        ))}
      </Checkbox.Group>
    </div>
  );
}
