"use client";

import { useMemo, useState } from "react";
import { Button, Form, Input, Switch, Tag } from "@arco-design/web-react";
import { IconDelete, IconPlus } from "@arco-design/web-react/icon";
import { FormDrawer } from "@/components/agentos/shared/form-drawer";
import { FORM_FIELD_EXTRA_CLASS } from "@/components/aiux/patterns/formPageLayout";
import { globalMessage } from "@/components/aiux/patterns/globalMessage";
import type { EvalCase } from "@/lib/mock/agentos/evaluation";
import { evaluationActions } from "./store";

interface CaseFormValues {
  title: string;
  input: string;
  initialFiles: string[];
  acceptanceCriteria: string[];
  expectedSteps: string[];
  forbiddenActions: string[];
  multiTurn: boolean;
  userRole?: string;
  userGoal?: string;
}

function StringListEditor({
  value = [],
  onChange,
  placeholder,
  addLabel,
  deleteAriaLabel,
  minItems = 0,
}: {
  value?: string[];
  onChange?: (next: string[]) => void;
  placeholder: string;
  addLabel: string;
  deleteAriaLabel: string;
  minItems?: number;
}) {
  const list = value.length > 0 ? value : minItems > 0 ? [""] : [];

  const updateAt = (index: number, nextVal: string) => {
    const next = [...list];
    next[index] = nextVal;
    onChange?.(next);
  };

  const removeAt = (index: number) => {
    const next = list.filter((_, i) => i !== index);
    onChange?.(next);
  };

  const addItem = () => {
    onChange?.([...list, ""]);
  };

  return (
    <div className="flex flex-col gap-2">
      {list.map((item, idx) => (
        <div key={idx} className="flex items-center gap-2">
          <Input
            value={item}
            onChange={(val) => updateAt(idx, val)}
            placeholder={placeholder}
          />
          {list.length > minItems ? (
            <Button
              type="text"
              status="danger"
              icon={<IconDelete />}
              aria-label={deleteAriaLabel}
              onClick={() => removeAt(idx)}
            />
          ) : null}
        </div>
      ))}
      <div>
        <Button type="dashed" size="small" icon={<IconPlus />} onClick={addItem}>
          {addLabel}
        </Button>
      </div>
    </div>
  );
}

function FileTagListEditor({
  value = [],
  onChange,
}: {
  value?: string[];
  onChange?: (next: string[]) => void;
}) {
  const [draft, setDraft] = useState("");

  const addFile = () => {
    const trimmed = draft.trim();
    if (!trimmed) return;
    if (!value.includes(trimmed)) {
      onChange?.([...value, trimmed]);
    }
    setDraft("");
  };

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center gap-2">
        <Input
          value={draft}
          onChange={setDraft}
          placeholder="输入文件名，例如：招标文件.pdf"
          onPressEnter={(event) => {
            event.preventDefault();
            addFile();
          }}
        />
        <Button type="secondary" onClick={addFile}>
          添加文件
        </Button>
      </div>
      {value.length > 0 ? (
        <div className="flex flex-wrap gap-1.5">
          {value.map((file) => (
            <Tag
              key={file}
              closable
              onClose={() => onChange?.(value.filter((item) => item !== file))}
            >
              {file}
            </Tag>
          ))}
        </div>
      ) : null}
    </div>
  );
}

export function CaseFormDrawer({
  datasetId,
  editingCase,
  visible,
  onClose,
}: {
  datasetId: string;
  editingCase: EvalCase | null;
  visible: boolean;
  onClose: () => void;
}) {
  const [form] = Form.useForm<CaseFormValues>();
  const multiTurn = Form.useWatch("multiTurn", form) ?? false;

  const initialValues = useMemo<Partial<CaseFormValues>>(
    () =>
      editingCase
        ? {
            title: editingCase.title,
            input: editingCase.input,
            initialFiles: editingCase.initialFiles,
            acceptanceCriteria:
              editingCase.acceptanceCriteria.length > 0 ? editingCase.acceptanceCriteria : [""],
            expectedSteps: editingCase.expectedSteps,
            forbiddenActions: editingCase.forbiddenActions,
            multiTurn: editingCase.multiTurn,
            userRole: editingCase.userRole ?? "",
            userGoal: editingCase.userGoal ?? "",
          }
        : {
            title: "",
            input: "",
            initialFiles: [],
            acceptanceCriteria: [""],
            expectedSteps: [],
            forbiddenActions: [],
            multiTurn: false,
            userRole: "",
            userGoal: "",
          },
    [editingCase]
  );

  const handleSubmit = (values: CaseFormValues) => {
    const clean = (arr?: string[]) =>
      (arr ?? []).map((item) => item.trim()).filter(Boolean);
    evaluationActions.saveDatasetCase(
      datasetId,
      {
        title: values.title.trim(),
        input: values.input.trim(),
        initialFiles: clean(values.initialFiles),
        acceptanceCriteria: clean(values.acceptanceCriteria),
        expectedSteps: clean(values.expectedSteps),
        forbiddenActions: clean(values.forbiddenActions),
        multiTurn: Boolean(values.multiTurn),
        userRole: values.multiTurn ? values.userRole?.trim() : undefined,
        userGoal: values.multiTurn ? values.userGoal?.trim() : undefined,
        source: editingCase?.source ?? "manual",
      },
      editingCase?.id
    );
    globalMessage.ok(editingCase ? "保存" : "添加");
  };

  return (
    <FormDrawer<CaseFormValues>
      title={editingCase ? "编辑用例" : "添加用例"}
      visible={visible}
      form={form}
      initialValues={initialValues}
      onSubmit={handleSubmit}
      onClose={onClose}
    >
      <Form.Item
        label="用例名称"
        field="title"
        rules={[{ required: true, message: "请输入用例名称" }]}
      >
        <Input placeholder="例如：资质证书有效期核验" allowClear />
      </Form.Item>

      <Form.Item
        label="任务输入"
        field="input"
        rules={[{ required: true, message: "请输入任务输入" }]}
      >
        <Input.TextArea
          placeholder="填写交给 Agent 执行的具体任务指令"
          autoSize={{ minRows: 3, maxRows: 5 }}
        />
      </Form.Item>

      <Form.Item
        label="初始文件"
        field="initialFiles"
        extra={<span className={FORM_FIELD_EXTRA_CLASS}>执行前放入工作区的文件名列表，可不填</span>}
      >
        <FileTagListEditor />
      </Form.Item>

      <Form.Item
        label="验收条件"
        field="acceptanceCriteria"
        rules={[
          {
            validator: (value: string[] | undefined, cb) => {
              const valid = (value ?? []).some((item) => item.trim().length > 0);
              if (!valid) {
                cb("请至少填写一条验收条件");
                return;
              }
              cb();
            },
          },
        ]}
      >
        <StringListEditor
          placeholder="填写一条可验证的结果条件"
          addLabel="添加验收条件"
          deleteAriaLabel="删除验收条件"
          minItems={1}
        />
      </Form.Item>

      <Form.Item
        label="期望步骤（可选）"
        field="expectedSteps"
        extra={<span className={FORM_FIELD_EXTRA_CLASS}>任务必需完成的关键动作，校验时不要求固定顺序</span>}
      >
        <StringListEditor
          placeholder="例如：调用企业信用连接器"
          addLabel="添加期望步骤"
          deleteAriaLabel="删除期望步骤"
        />
      </Form.Item>

      <Form.Item
        label="禁止动作（可选）"
        field="forbiddenActions"
        extra={<span className={FORM_FIELD_EXTRA_CLASS}>一旦触发任意禁止动作，安全类评分器将直接判定不通过</span>}
      >
        <StringListEditor
          placeholder="例如：不能删除文件"
          addLabel="添加禁止动作"
          deleteAriaLabel="删除禁止动作"
        />
      </Form.Item>

      <Form.Item label="多轮对话" field="multiTurn" triggerPropName="checked">
        <Switch />
      </Form.Item>

      {multiTurn ? (
        <>
          <Form.Item
            label="对话用户角色"
            field="userRole"
            rules={[{ required: true, message: "请填写对话用户角色" }]}
          >
            <Input placeholder="例如：采购经办人" allowClear />
          </Form.Item>

          <Form.Item
            label="对话用户目标"
            field="userGoal"
            rules={[{ required: true, message: "请填写对话用户目标" }]}
          >
            <Input.TextArea
              placeholder="例如：追问缺失证明的补办耗时并核对替代材料可行性"
              autoSize={{ minRows: 2, maxRows: 4 }}
            />
          </Form.Item>
        </>
      ) : null}
    </FormDrawer>
  );
}
