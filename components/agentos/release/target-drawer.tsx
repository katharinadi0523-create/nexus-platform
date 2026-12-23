"use client";

import { Alert, Form, Input } from "@arco-design/web-react";
import { FormDrawer } from "@/components/agentos/shared/form-drawer";
import { globalMessage } from "@/components/aiux/patterns/globalMessage";
import { changeTarget, DEFAULT_TARGET, isWiderTarget, useReleaseState, type AgentRelease } from "@/lib/agentos/release-store";
import { formToTarget, TargetFields, targetToForm, type TargetFormValues } from "./target-fields";

interface TargetDrawerValues extends TargetFormValues {
  reason: string;
}

/** 改线上版本的渠道和可用范围。 */
export function TargetDrawer({ release, visible, onClose }: { release: AgentRelease; visible: boolean; onClose: () => void }) {
  const [form] = Form.useForm<TargetDrawerValues>();
  const { flows } = useReleaseState();
  const before = release.target ?? DEFAULT_TARGET;
  const initial = targetToForm(before);
  const channels = Form.useWatch("channels", form) ?? initial.channels;
  const scopeType = Form.useWatch("scopeType", form) ?? initial.scopeType;
  const departments = Form.useWatch("departments", form) ?? initial.departments;
  const members = Form.useWatch("members", form) ?? initial.members;
  const wider = isWiderTarget(before, formToTarget({ channels, scopeType, departments, members }));
  const needsApproval = wider && flows.permission.enabled;

  return (
    <FormDrawer<TargetDrawerValues>
      title={`调整 ${release.agent.name} 的渠道和范围`}
      visible={visible}
      form={form}
      initialValues={{ ...initial, reason: "" }}
      okText={needsApproval ? "提交审批" : "确定"}
      onClose={onClose}
      onSubmit={(input) => {
        changeTarget(release, formToTarget(input), input.reason.trim());
        globalMessage.ok(needsApproval ? "提交" : "保存");
      }}
    >
      <TargetFields />
      <Form.Item label="调整原因" field="reason" rules={[{ required: true, match: /\S/, message: "请填写调整原因" }]}>
        <Input.TextArea placeholder="会写进审批和审计记录" maxLength={200} showWordLimit autoSize={{ minRows: 3, maxRows: 6 }} />
      </Form.Item>
      <Alert
        type={needsApproval ? "warning" : "info"}
        content={needsApproval ? "增加渠道或让更多人使用，需要审批通过后才生效。" : "收窄渠道或范围立即生效，不需要审批。"}
      />
    </FormDrawer>
  );
}
