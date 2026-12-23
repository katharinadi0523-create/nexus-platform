"use client";

import { useMemo } from "react";
import { Button, Form, Input, Select } from "@arco-design/web-react";
import { IconDelete, IconPlus } from "@arco-design/web-react/icon";
import { FormDrawer } from "@/components/agentos/shared/form-drawer";
import { OptionCards } from "@/components/agentos/shared/option-cards";
import { FORM_FIELD_EXTRA_CLASS } from "@/components/aiux/patterns/formPageLayout";
import { globalMessage } from "@/components/aiux/patterns/globalMessage";
import {
  GRADER_DIMENSION_CONFIG,
  GRADER_TYPE_CONFIG,
  JUDGE_MODEL_OPTIONS,
  type EvalGrader,
  type GraderDimension,
  type GraderType,
} from "@/lib/mock/agentos/evaluation";
import { evaluationActions } from "./store";

interface GraderFormValues {
  name: string;
  type: GraderType;
  dimension: GraderDimension;
  description: string;
  code?: string;
  rubric?: string;
  judgeModel?: string;
  passExamples?: string[];
  failExamples?: string[];
  humanInstructions?: string;
}

const DEFAULT_PYTHON_CODE = `def grade(trace, files, expected):
    return True, "校验通过"`;

function ExampleListInput({
  value = [""],
  onChange,
  placeholder,
  addLabel,
  deleteAriaLabel,
}: {
  value?: string[];
  onChange?: (next: string[]) => void;
  placeholder: string;
  addLabel: string;
  deleteAriaLabel: string;
}) {
  const list = value.length > 0 ? value : [""];
  return (
    <div className="flex flex-col gap-2">
      {list.map((item, idx) => (
        <div key={idx} className="flex items-start gap-2">
          <Input.TextArea
            value={item}
            onChange={(val) => {
              const next = [...list];
              next[idx] = val;
              onChange?.(next);
            }}
            placeholder={placeholder}
            autoSize={{ minRows: 2, maxRows: 3 }}
          />
          {list.length > 1 ? (
            <Button
              type="text"
              status="danger"
              icon={<IconDelete />}
              aria-label={deleteAriaLabel}
              onClick={() => onChange?.(list.filter((_, i) => i !== idx))}
            />
          ) : null}
        </div>
      ))}
      <div>
        <Button
          type="dashed"
          size="small"
          icon={<IconPlus />}
          onClick={() => onChange?.([...list, ""])}
        >
          {addLabel}
        </Button>
      </div>
    </div>
  );
}

export function GraderFormDrawer({
  editingGrader,
  visible,
  onClose,
}: {
  editingGrader: EvalGrader | null;
  visible: boolean;
  onClose: () => void;
}) {
  const [form] = Form.useForm<GraderFormValues>();
  const selectedType = Form.useWatch("type", form) ?? editingGrader?.type ?? "code";
  const selectedDimension = Form.useWatch("dimension", form) ?? editingGrader?.dimension ?? "outcome";

  const initialValues = useMemo<Partial<GraderFormValues>>(
    () =>
      editingGrader
        ? {
            name: editingGrader.name,
            type: editingGrader.type,
            dimension: editingGrader.dimension,
            description: editingGrader.description,
            code: editingGrader.code ?? DEFAULT_PYTHON_CODE,
            rubric: editingGrader.rubric ?? "",
            judgeModel: editingGrader.judgeModel ?? JUDGE_MODEL_OPTIONS[0].value,
            passExamples:
              editingGrader.passExamples && editingGrader.passExamples.length > 0
                ? editingGrader.passExamples
                : [""],
            failExamples:
              editingGrader.failExamples && editingGrader.failExamples.length > 0
                ? editingGrader.failExamples
                : [""],
            humanInstructions: editingGrader.humanInstructions ?? "",
          }
        : {
            name: "",
            type: "code",
            dimension: "outcome",
            description: "",
            code: DEFAULT_PYTHON_CODE,
            rubric: "",
            judgeModel: JUDGE_MODEL_OPTIONS[0].value,
            passExamples: [""],
            failExamples: [""],
            humanInstructions: "",
          },
    [editingGrader]
  );

  const handleSubmit = (values: GraderFormValues) => {
    const clean = (arr?: string[]) => (arr ?? []).map((item) => item.trim()).filter(Boolean);
    const description =
      values.description.trim() ||
      (values.dimension === "safety"
        ? "安全类不合格时整条用例直接不通过。"
        : "自定义评测评分规则。");
    evaluationActions.saveGrader(
      {
        name: values.name.trim(),
        type: values.type,
        dimension: values.dimension,
        requiresTrace: values.dimension === "process",
        description,
        code: values.type === "code" ? values.code : undefined,
        rubric: values.type === "model" ? values.rubric?.trim() : undefined,
        judgeModel: values.type === "model" ? values.judgeModel : undefined,
        passExamples: values.type === "model" ? clean(values.passExamples) : undefined,
        failExamples: values.type === "model" ? clean(values.failExamples) : undefined,
        humanInstructions: values.type === "human" ? values.humanInstructions?.trim() : undefined,
      },
      editingGrader?.id
    );
    globalMessage.ok(editingGrader ? "保存" : "创建");
  };

  return (
    <FormDrawer<GraderFormValues>
      title={editingGrader ? "编辑评分器" : "新建评分器"}
      visible={visible}
      form={form}
      initialValues={initialValues}
      onSubmit={handleSubmit}
      onClose={onClose}
    >
      <Form.Item
        label="名称"
        field="name"
        rules={[{ required: true, message: "请输入评分器名称" }]}
      >
        <Input placeholder="例如：标书条款引用准确" allowClear />
      </Form.Item>

      <Form.Item
        label="类型"
        field="type"
        rules={[{ required: true, message: "请选择评分器类型" }]}
      >
        <OptionCards
          columns={3}
          ariaLabel="评分器类型"
          options={GRADER_TYPE_CONFIG.map((item) => ({
            value: item.value,
            title: item.label,
            description: item.description,
          }))}
        />
      </Form.Item>

      <Form.Item
        label="看什么"
        field="dimension"
        rules={[{ required: true, message: "请选择评测维度" }]}
        extra={
          selectedDimension === "safety" ? (
            <span className="text-[14px] leading-[22px] text-[color:rgb(var(--danger-6))]">
              安全类评分器不合格时，整条用例直接不通过
            </span>
          ) : (
            <span className={FORM_FIELD_EXTRA_CLASS}>
              过程类评分器在看不到执行过程的外部 Agent（A2A / API）上不生效
            </span>
          )
        }
      >
        <Select placeholder="请选择看什么">
          {GRADER_DIMENSION_CONFIG.map((item) => (
            <Select.Option key={item.value} value={item.value}>
              {item.label}
            </Select.Option>
          ))}
        </Select>
      </Form.Item>

      <Form.Item label="规则说明" field="description">
        <Input.TextArea
          placeholder="简短说明这个评分器校验的目标与判定条件"
          autoSize={{ minRows: 2, maxRows: 4 }}
        />
      </Form.Item>

      {selectedType === "code" ? (
        <Form.Item
          label="Python 代码"
          field="code"
          rules={[{ required: true, message: "请输入 Python 校验代码" }]}
          extra={<span className={FORM_FIELD_EXTRA_CLASS}>函数返回 (passed: bool, reason: str)</span>}
        >
          <Input.TextArea
            style={{ fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace", fontSize: 13 }}
            autoSize={{ minRows: 6, maxRows: 12 }}
            placeholder={DEFAULT_PYTHON_CODE}
          />
        </Form.Item>
      ) : null}

      {selectedType === "model" ? (
        <>
          <Form.Item
            label="裁判模型"
            field="judgeModel"
            rules={[{ required: true, message: "请选择裁判模型" }]}
          >
            <Select placeholder="请选择裁判模型">
              {JUDGE_MODEL_OPTIONS.map((opt) => (
                <Select.Option key={opt.value} value={opt.value}>
                  {opt.label}
                </Select.Option>
              ))}
            </Select>
          </Form.Item>

          <Form.Item
            label="评判标准"
            field="rubric"
            rules={[{ required: true, message: "请填写评判标准" }]}
          >
            <Input.TextArea
              placeholder="明确写出通过与不通过的边界条件，避免模糊打分"
              autoSize={{ minRows: 3, maxRows: 6 }}
            />
          </Form.Item>

          <Form.Item
            label="通过示例"
            field="passExamples"
            rules={[
              {
                validator: (value: string[] | undefined, cb) => {
                  if (!(value ?? []).some((item) => item.trim().length > 0)) {
                    cb("请至少填写一条通过示例");
                    return;
                  }
                  cb();
                },
              },
            ]}
          >
            <ExampleListInput
              placeholder="填写一条符合标准的通过示例"
              addLabel="添加通过示例"
              deleteAriaLabel="删除通过示例"
            />
          </Form.Item>

          <Form.Item
            label="不通过示例"
            field="failExamples"
            rules={[
              {
                validator: (value: string[] | undefined, cb) => {
                  if (!(value ?? []).some((item) => item.trim().length > 0)) {
                    cb("请至少填写一条不通过示例");
                    return;
                  }
                  cb();
                },
              },
            ]}
          >
            <ExampleListInput
              placeholder="填写一条应判不通过的反例"
              addLabel="添加不通过示例"
              deleteAriaLabel="删除不通过示例"
            />
          </Form.Item>
        </>
      ) : null}

      {selectedType === "human" ? (
        <Form.Item
          label="给复核人的说明"
          field="humanInstructions"
          rules={[{ required: true, message: "请填写给复核人的说明" }]}
        >
          <Input.TextArea
            placeholder="写出复核人需要逐项核对的要点和判定口径"
            autoSize={{ minRows: 4, maxRows: 8 }}
          />
        </Form.Item>
      ) : null}
    </FormDrawer>
  );
}
