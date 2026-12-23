"use client";

import { Alert, Button, Form, Input, Select, Switch } from "@arco-design/web-react";
import { IconDelete, IconPlus } from "@arco-design/web-react/icon";
import { FormDrawer } from "@/components/agentos/shared/form-drawer";
import { FORM_FIELD_EXTRA_CLASS } from "@/components/aiux/patterns/formPageLayout";
import { globalMessage } from "@/components/aiux/patterns/globalMessage";
import { saveFlow, useReleaseState } from "@/lib/agentos/release-store";
import { APPROVAL_TYPE_LABEL, SPACE_PEOPLE, type ApprovalFlow, type ApprovalType, type FlowStep } from "@/lib/mock/agentos/releases";

const MAX_STEPS = 4;
const PEOPLE_OPTIONS = SPACE_PEOPLE.map((person) => ({ value: person.name, label: `${person.name}（${person.role}）` }));

export function FlowDrawer({ type, visible, onClose }: { type: ApprovalType; visible: boolean; onClose: () => void }) {
  const [form] = Form.useForm<ApprovalFlow>();
  const flow = useReleaseState().flows[type];
  const enabled = Form.useWatch("enabled", form) ?? flow.enabled;
  const label = APPROVAL_TYPE_LABEL[type];

  return (
    <FormDrawer<ApprovalFlow>
      title={`设置${label}审批`}
      visible={visible}
      form={form}
      initialValues={flow}
      onClose={onClose}
      onSubmit={(values) => {
        saveFlow(type, { enabled: values.enabled, steps: values.steps ?? flow.steps });
        globalMessage.ok("保存");
      }}
    >
      <Form.Item label="需要审批" field="enabled" triggerPropName="checked">
        <Switch />
      </Form.Item>
      {enabled ? null : (
        <Alert className="mb-5" type="warning" content={`关闭后，${label}申请提交后立即生效，仍会写进审计记录。`} />
      )}
      {enabled ? (
        <Form.List field="steps">
          {(fields, { add, remove }) => (
            <div className="flex flex-col gap-4">
              {fields.map((field, index) => (
                <div key={field.key} className="rounded-[8px] border border-[color:var(--yb-border-2)] px-4 pt-4">
                  <div className="mb-3 flex h-6 items-center justify-between">
                    <span className="text-[14px] leading-[22px] font-semibold text-[color:var(--color-text-1)]">第 {index + 1} 步</span>
                    <Button
                      type="text"
                      size="small"
                      icon={<IconDelete />}
                      disabled={fields.length === 1}
                      aria-label={`删除第 ${index + 1} 步`}
                      onClick={() => remove(index)}
                    />
                  </div>
                  <Form.Item label="步骤名称" field={`${field.field}.name`} rules={[{ required: true, match: /\S/, message: "请填写步骤名称" }]}>
                    <Input placeholder="例如：安全审核" maxLength={20} />
                  </Form.Item>
                  <Form.Item
                    label="审批人"
                    field={`${field.field}.approvers`}
                    rules={[{ required: true, type: "array", minLength: 2, message: "请至少选两人，避免提交人自己审批" }]}
                    extra={<span className={FORM_FIELD_EXTRA_CLASS}>其中一人处理即可，提交人不能审批自己的申请。</span>}
                  >
                    <Select mode="multiple" placeholder="请选择审批人" options={PEOPLE_OPTIONS} />
                  </Form.Item>
                </div>
              ))}
              <Button
                type="dashed"
                long
                icon={<IconPlus />}
                disabled={fields.length >= MAX_STEPS}
                onClick={() => add({ name: "", approvers: [] } satisfies FlowStep)}
              >
                增加一步
              </Button>
              <p className={FORM_FIELD_EXTRA_CLASS}>按顺序逐步处理。修改只影响之后提交的申请。</p>
            </div>
          )}
        </Form.List>
      ) : null}
    </FormDrawer>
  );
}
