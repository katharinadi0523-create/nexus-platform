"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Form, Input, Modal, Select } from "@arco-design/web-react";
import { AgentKindIcon } from "@/components/agentos/shared/agent-fields";
import { OptionCards } from "@/components/agentos/shared/option-cards";
import { FORM_PAGE_ARCO_CLASS, FORM_PAGE_FORM_STYLE } from "@/components/aiux/patterns/formPageLayout";
import { globalMessage } from "@/components/aiux/patterns/globalMessage";
import { AGENT_KINDS, type AgentKind } from "@/lib/agentos/agent-kinds";
import { addAgent, currentTimestamp, CURRENT_USER } from "@/lib/agentos/agent-store";
import type { SecurityLevel } from "@/lib/security-level";

interface AgentFormValues {
  name: string;
  description: string;
  securityLevel: SecurityLevel;
}

const KIND_OPTIONS = (Object.keys(AGENT_KINDS) as AgentKind[])
  .filter((kind) => AGENT_KINDS[kind].entry === "create")
  .map((kind) => ({
    value: kind,
    title: AGENT_KINDS[kind].label,
    description: AGENT_KINDS[kind].description,
    icon: <AgentKindIcon kind={kind} />,
    disabled: !AGENT_KINDS[kind].available,
    badge: AGENT_KINDS[kind].available ? undefined : "后续支持",
  }));

const SECURITY_LEVELS: SecurityLevel[] = ["公开", "内部", "秘密"];

/** 要填的内容多，走单独的表单页。 */
const FORM_PAGES: Partial<Record<AgentKind, string>> = {
  team: "/agents/create/team",
  hosted: "/agents/create/hosted",
};

/** 创建后进入各自的配置页。 */
const CONFIG_PAGES: Partial<Record<AgentKind, (id: string, params: URLSearchParams) => string>> = {
  claw: (id, params) => `/claw-hub-next/claws/${id}?${params.toString()}`,
  multi: (id) => `/multi-agent/create?id=${id}`,
  workflow: (id) => `/agent/${id}`,
};

export function CreateAgentModal({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const router = useRouter();
  const [kind, setKind] = useState<AgentKind>("claw");
  const [form] = Form.useForm<AgentFormValues>();
  const configPage = CONFIG_PAGES[kind];

  const submit = async () => {
    if (!configPage) {
      router.push(FORM_PAGES[kind] ?? "/agents");
      return;
    }
    let values: AgentFormValues;
    try {
      values = await form.validate();
    } catch {
      return;
    }
    const id = `${kind}-${Date.now()}`;
    const updatedAt = currentTimestamp();
    const href = configPage(
      id,
      new URLSearchParams({
        name: values.name,
        creator: CURRENT_USER,
        securityLevel: values.securityLevel,
        summary: values.description,
        updatedAt,
        updatedBy: CURRENT_USER,
      })
    );
    addAgent({
      ...values,
      id,
      kind,
      location: "平台",
      health: "stopped",
      publish: "draft",
      owner: CURRENT_USER,
      updatedAt,
      updatedBy: CURRENT_USER,
      href,
    });
    globalMessage.ok("创建");
    router.push(href);
  };

  return (
    <Modal
      title="新建智能体"
      visible={visible}
      onCancel={onClose}
      onOk={() => void submit()}
      okText={configPage ? "创建" : "下一步"}
      cancelText="取消"
      style={{ width: 920 }}
      unmountOnExit
    >
      <OptionCards
        ariaLabel="智能体类别"
        options={KIND_OPTIONS}
        columns={3}
        value={kind}
        onChange={(value) => setKind(value as AgentKind)}
      />
      {configPage ? (
        <Form<AgentFormValues>
          form={form}
          layout="vertical"
          className={`${FORM_PAGE_ARCO_CLASS} mt-6`}
          style={FORM_PAGE_FORM_STYLE}
          requiredSymbol
          initialValues={{ securityLevel: "内部" }}
        >
          <Form.Item label="名称" field="name" rules={[{ required: true, message: "请输入名称" }]}>
            <Input placeholder="例如：值班助手" maxLength={30} showWordLimit />
          </Form.Item>
          <Form.Item label="描述" field="description" rules={[{ required: true, message: "请输入描述" }]}>
            <Input.TextArea placeholder="它负责什么、给谁用" autoSize={{ minRows: 2, maxRows: 4 }} />
          </Form.Item>
          <Form.Item label="密级" field="securityLevel" rules={[{ required: true }]}>
            <Select options={SECURITY_LEVELS} style={{ width: 208 }} />
          </Form.Item>
        </Form>
      ) : null}
    </Modal>
  );
}
