"use client";

import { useMemo } from "react";
import Link from "next/link";
import { Checkbox, Form, Input, InputNumber, Select } from "@arco-design/web-react";
import { useEvaluationState } from "@/components/agentos/evaluation/store";
import { FormDrawer } from "@/components/agentos/shared/form-drawer";
import { FORM_CTRL_W_160, FORM_FIELD_EXTRA_CLASS } from "@/components/aiux/patterns/formPageLayout";
import { globalMessage } from "@/components/aiux/patterns/globalMessage";
import { createSkillRun, type SkillRunInput } from "@/lib/agentos/skill-evaluation-store";
import { MODEL_IDS } from "@/lib/mock/agentos/operations";
import { NO_SKILL, SKILL_DIMENSIONS } from "@/lib/mock/agentos/skill-evaluation";

type FormValues = Omit<SkillRunInput, "skillId" | "skillName" | "creator">;

const ALL_DIMENSIONS = SKILL_DIMENSIONS.map((item) => item.key);

export function SkillRunFormDrawer({
  visible,
  skill,
  versions,
  defaultDatasetId,
  onClose,
  onCreated,
}: {
  visible: boolean;
  skill: { id: string; displayName: string; owner: string };
  /** 从新到旧 */
  versions: string[];
  defaultDatasetId?: string;
  onClose: () => void;
  onCreated: (runId: string) => void;
}) {
  const { datasets, graders } = useEvaluationState();
  const [form] = Form.useForm<FormValues>();
  const version = Form.useWatch("version", form) ?? versions[0];
  const usableDatasets = useMemo(() => datasets.filter((item) => item.cases.length > 0), [datasets]);

  const initialValues: Partial<FormValues> = {
    name: "",
    version: versions[0],
    compareVersion: versions[1] ?? NO_SKILL,
    datasetId: usableDatasets.find((item) => item.id === defaultDatasetId)?.id,
    dimensionKeys: ALL_DIMENSIONS,
    model: MODEL_IDS[0],
    runsPerCase: 3,
  };

  const submit = (values: FormValues) => {
    const cases = usableDatasets.find((item) => item.id === values.datasetId)?.cases ?? [];
    const id = createSkillRun({ ...values, name: values.name.trim(), skillId: skill.id, skillName: skill.displayName, creator: skill.owner }, cases);
    globalMessage.ok("创建");
    onCreated(id);
  };

  return (
    <FormDrawer<FormValues> title="新建评测" okText="开始评测" visible={visible} form={form} initialValues={initialValues} onSubmit={submit} onClose={onClose}>
      <Form.Item label="评测名称" field="name" rules={[{ required: true, match: /\S/, message: "请输入评测名称" }]}>
        <Input placeholder="例如：v1.1 上线前评测" allowClear maxLength={40} showWordLimit />
      </Form.Item>
      <Form.Item label="评测版本" field="version" rules={[{ required: true, message: "请选择评测版本" }]}>
        <Select
          options={versions}
          onChange={(next: string) => {
            if (form.getFieldValue("compareVersion") === next) form.setFieldValue("compareVersion", NO_SKILL);
          }}
        />
      </Form.Item>
      <Form.Item
        label="和谁对照"
        field="compareVersion"
        extra={<span className={FORM_FIELD_EXTRA_CLASS}>选“{NO_SKILL}”能看出技能本身有没有用，选旧版本能看出改动有没有变好</span>}
      >
        <Select placeholder="不对照" allowClear options={[NO_SKILL, ...versions.filter((item) => item !== version)]} />
      </Form.Item>
      <Form.Item
        label="评测集"
        field="datasetId"
        rules={[{ required: true, message: "请选择评测集" }]}
        extra={
          <span className={FORM_FIELD_EXTRA_CLASS}>
            和 Agent 评测共用，
            <Link href="/agent-evaluation?tab=datasets" className="text-[color:rgb(var(--primary-6))]">
              管理评测集
            </Link>
          </span>
        }
      >
        <Select placeholder="请选择评测集" options={usableDatasets.map((item) => ({ value: item.id, label: `${item.name}（${item.cases.length} 条）` }))} />
      </Form.Item>
      <Form.Item
        label="评分维度"
        field="dimensionKeys"
        rules={[{ required: true, type: "array", minLength: 1, message: "请至少选择一个评分维度" }]}
      >
        <Checkbox.Group className="flex w-full flex-col gap-3">
          {SKILL_DIMENSIONS.map((item) => (
            <Checkbox key={item.key} value={item.key} className="!flex !items-start [&_.arco-checkbox-text]:min-w-0">
              <span className="block text-[14px] leading-[22px] text-[color:var(--color-text-1)]">{item.label}</span>
              <span className="block text-[12px] leading-[18px] text-[color:var(--color-text-3)]">
                {item.description}。评分器：{item.graderIds.map((id) => graders.find((grader) => grader.id === id)?.name ?? "已删除").join("、")}
              </span>
            </Checkbox>
          ))}
        </Checkbox.Group>
      </Form.Item>
      <Form.Item label="执行模型" field="model" rules={[{ required: true, message: "请选择执行模型" }]}>
        <Select options={MODEL_IDS} />
      </Form.Item>
      <Form.Item
        label="每条运行次数"
        field="runsPerCase"
        rules={[{ required: true, message: "请填写每条运行次数" }]}
        extra={<span className={FORM_FIELD_EXTRA_CLASS}>多跑几次能减少偶然结果的影响，Token 用量也会相应增加</span>}
      >
        <InputNumber min={1} max={10} precision={0} style={{ width: FORM_CTRL_W_160 }} />
      </Form.Item>
    </FormDrawer>
  );
}
