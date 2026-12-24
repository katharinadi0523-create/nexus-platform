"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Form, Modal } from "@arco-design/web-react";
import { BasicFields, DEFAULT_SECURITY_LEVEL, type BasicValues } from "@/components/agentos/agents/basic-fields";
import { AgentKindIcon } from "@/components/agentos/shared/agent-fields";
import { OptionCards } from "@/components/agentos/shared/option-cards";
import { FORM_PAGE_ARCO_CLASS, FORM_PAGE_FORM_STYLE } from "@/components/aiux/patterns/formPageLayout";
import { globalMessage } from "@/components/aiux/patterns/globalMessage";
import { AGENT_KINDS, agentConfigHref, type AgentKind } from "@/lib/agentos/agent-kinds";
import { addAgent, currentTimestamp, CURRENT_USER } from "@/lib/agentos/agent-store";
import type { AgentDetail } from "@/lib/mock/agentos/agent-details";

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

type CreatableKind = "claw" | "team" | "multi" | "workflow" | "hosted";

const isCreatable = (value: string | null | undefined): value is CreatableKind => KIND_OPTIONS.some((option) => option.value === value && !option.disabled);

/** 创建后先进各自的配置页，填这一类特有的内容。 */
const CONFIG_PAGES: Record<CreatableKind, (id: string, params: URLSearchParams) => string> = {
  claw: (id, params) => `/claw-hub-next/claws/${id}?${params.toString()}`,
  multi: (id) => `/multi-agent/create?id=${id}`,
  workflow: (id) => `/agent/${id}`,
  team: agentConfigHref,
  hosted: agentConfigHref,
};

/** 有详情页的几类，先存一份空配置。 */
function emptyDetail(kind: CreatableKind, description: string): AgentDetail | undefined {
  if (kind !== "team" && kind !== "hosted") return undefined;
  return {
    description,
    skills: [],
    connectors: [],
    credentials: [],
    memberOf: [],
    ...(kind === "team" ? { team: { members: [], goal: "", instructions: "", files: [] } } : {}),
  };
}

/** 新建智能体。哪一类都填同样的基础信息，所以切换类别时弹窗大小不变。 */
export function CreateAgentModal({ visible, initialKind, onClose }: { visible: boolean; /** 从某一类的入口进来时先选中它 */ initialKind?: string | null; onClose: () => void }) {
  const router = useRouter();
  const [kind, setKind] = useState<CreatableKind>(isCreatable(initialKind) ? initialKind : "claw");
  const [form] = Form.useForm<BasicValues>();

  const submit = async () => {
    let values: BasicValues;
    try {
      values = await form.validate();
    } catch {
      return;
    }
    const name = values.name.trim();
    const id = `${kind}-${Date.now()}`;
    const updatedAt = currentTimestamp();
    const detail = emptyDetail(kind, values.description);
    const configHref = CONFIG_PAGES[kind](
      id,
      new URLSearchParams({
        name,
        creator: CURRENT_USER,
        securityLevel: values.securityLevel,
        summary: values.description,
        updatedAt,
        updatedBy: CURRENT_USER,
      })
    );
    addAgent(
      {
        ...values,
        name,
        id,
        kind,
        location: "平台",
        health: "stopped",
        publish: "draft",
        owner: CURRENT_USER,
        updatedAt,
        updatedBy: CURRENT_USER,
        href: detail ? `/agents/${id}` : configHref,
      },
      detail
    );
    globalMessage.ok("创建");
    router.push(configHref);
  };

  return (
    <Modal title="新建智能体" visible={visible} onCancel={onClose} onOk={() => void submit()} okText="创建" cancelText="取消" style={{ width: 920 }} autoFocus={false} unmountOnExit>
      <OptionCards ariaLabel="智能体类别" options={KIND_OPTIONS} columns={3} value={kind} onChange={(value) => isCreatable(value) && setKind(value)} />
      <Form<BasicValues>
        form={form}
        layout="vertical"
        className={`${FORM_PAGE_ARCO_CLASS} mt-6 [&_.arco-form-item-wrapper]:!max-w-none [&_.arco-form-message]:absolute`}
        style={FORM_PAGE_FORM_STYLE}
        requiredSymbol
        initialValues={{ securityLevel: DEFAULT_SECURITY_LEVEL }}
      >
        <BasicFields />
      </Form>
    </Modal>
  );
}
