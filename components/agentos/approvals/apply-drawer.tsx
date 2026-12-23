"use client";

import Link from "next/link";
import { Alert, Form, Input, Select } from "@arco-design/web-react";
import { AgentSelect } from "@/components/agentos/shared/agent-fields";
import { FormDrawer } from "@/components/agentos/shared/form-drawer";
import { OptionCards } from "@/components/agentos/shared/option-cards";
import { globalMessage } from "@/components/aiux/patterns/globalMessage";
import { useAgents } from "@/lib/agentos/agent-store";
import { submitApproval, useReleaseState } from "@/lib/agentos/release-store";
import { APPROVAL_TYPES, type ApprovalType, type LabeledValue } from "@/lib/mock/agentos/releases";

type ApplyType = Exclude<ApprovalType, "release">;

interface ApplyValues {
  type: ApplyType;
  name?: string;
  endpoint?: string;
  agentId?: string;
  environment?: string;
  resource?: string;
  access?: string;
  reason: string;
}

const TYPE_OPTIONS = APPROVAL_TYPES.filter((item) => item.value !== "release").map(({ value, label, description }) => ({
  value,
  title: label,
  description,
}));

/** 注册、准入、权限变更从这里提交；发布从发布中心提交，因为要先选版本。 */
export function ApplyDrawer({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const [form] = Form.useForm<ApplyValues>();
  const agents = useAgents();
  const { flows } = useReleaseState();
  const type = Form.useWatch("type", form) ?? "register";
  const flow = flows[type];

  const submit = (values: ApplyValues) => {
    const agent = agents.find((item) => item.id === values.agentId);
    const subject = agent?.name ?? values.name?.trim() ?? "";
    const content: Record<ApplyType, { title: string; fields: LabeledValue[] }> = {
      register: {
        title: `注册 ${subject}`,
        fields: [{ label: "接入地址", value: values.endpoint?.trim() || "由平台运行" }],
      },
      access: {
        title: `${subject} 申请进入${values.environment}`,
        fields: [
          { label: "申请环境", value: values.environment ?? "" },
          { label: "运行位置", value: agent?.location ?? "—" },
        ],
      },
      permission: {
        title: `${subject} 申请访问${values.resource?.trim()}`,
        fields: [
          { label: "申请资源", value: values.resource?.trim() ?? "" },
          { label: "申请权限", value: values.access ?? "" },
        ],
      },
    };
    submitApproval({ type: values.type, subject, agentId: agent?.id, reason: values.reason.trim(), ...content[values.type] });
    globalMessage.ok("提交");
  };

  return (
    <FormDrawer<ApplyValues>
      title="提交申请"
      visible={visible}
      form={form}
      initialValues={{ type: "register", environment: "生产环境（只读）", access: "只读", reason: "" }}
      okText="提交"
      onClose={onClose}
      onSubmit={submit}
    >
      <Form.Item label="申请类型" field="type">
        <OptionCards options={TYPE_OPTIONS} ariaLabel="申请类型" />
      </Form.Item>
      {type === "register" ? (
        <>
          <Form.Item label="智能体名称" field="name" rules={[{ required: true, match: /\S/, message: "请填写智能体名称" }]}>
            <Input placeholder="例如：合同比对 Agent" maxLength={40} />
          </Form.Item>
          <Form.Item label="接入地址" field="endpoint" rules={[{ match: /^https?:\/\/\S+$/, message: "请填写 http 或 https 开头的地址" }]}>
            <Input placeholder="外部服务的地址；由平台运行的不用填" />
          </Form.Item>
        </>
      ) : (
        <Form.Item label="智能体" field="agentId" rules={[{ required: true, message: "请选择智能体" }]}>
          <AgentSelect agents={agents} placeholder="请选择智能体" />
        </Form.Item>
      )}
      {type === "access" ? (
        <Form.Item label="申请环境" field="environment">
          <Select options={["生产环境（只读）", "生产环境"]} />
        </Form.Item>
      ) : null}
      {type === "permission" ? (
        <>
          <Form.Item label="申请资源" field="resource" rules={[{ required: true, match: /\S/, message: "请填写申请资源" }]}>
            <Input placeholder="例如：知识库「采购合同库」" maxLength={60} />
          </Form.Item>
          <Form.Item label="申请权限" field="access">
            <Select options={["只读", "读写", "管理"]} />
          </Form.Item>
        </>
      ) : null}
      <Form.Item label="申请理由" field="reason" rules={[{ required: true, match: /\S/, message: "请填写申请理由" }]}>
        <Input.TextArea placeholder="用来做什么，为什么需要" maxLength={200} showWordLimit autoSize={{ minRows: 3, maxRows: 6 }} />
      </Form.Item>
      <Alert
        type="info"
        content={
          <>
            {flow.enabled ? `审批顺序：${flow.steps.map((step) => step.name).join("、")}。` : "这类申请没有开启审批，提交后立即生效。"}
            要发布版本，请到
            <Link href="/release-center" className="mx-1 text-[color:rgb(var(--primary-6))] no-underline">
              发布中心
            </Link>
            提交。
          </>
        }
      />
    </FormDrawer>
  );
}
