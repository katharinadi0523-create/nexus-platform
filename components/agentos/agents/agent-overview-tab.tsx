"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button, Form, Input, Modal, Select } from "@arco-design/web-react";
import { AgentEnvironment } from "@/components/agentos/agents/agent-environment";
import { TeamOverview } from "@/components/agentos/agents/team-overview";
import { AgentModelSelect } from "@/components/agentos/model-connections/model-fields";
import { AgentNameLink, agentTypeLabel } from "@/components/agentos/shared/agent-fields";
import { FieldList, type Field } from "@/components/agentos/shared/field-list";
import { FormDrawer } from "@/components/agentos/shared/form-drawer";
import { SectionCard } from "@/components/agentos/shared/section-card";
import { globalMessage } from "@/components/aiux/patterns/globalMessage";
import { currentTimestamp, CURRENT_USER, updateAgent, updateAgentDetail, useAgents } from "@/lib/agentos/agent-store";
import { assignModelRoute } from "@/lib/mock/agentos/model-routes";
import type { AgentDetail } from "@/lib/mock/agentos/agent-details";
import type { AgentRecord } from "@/lib/mock/agentos/agents";
import { gatewayKeyHref, summarizeGatewayScopes, useAgentGatewayKey } from "@/lib/mock/agentos/resource-gateway";

const join = (items: string[]) => (items.length ? items.join("、") : undefined);

interface ConfigValues {
  name: string;
  description: string;
  model?: string;
  prompt?: string;
}

function EditConfigDrawer({ agent, detail, visible, onClose }: { agent: AgentRecord; detail: AgentDetail; visible: boolean; onClose: () => void }) {
  const [form] = Form.useForm<ConfigValues>();
  const hosted = agent.kind === "hosted";

  return (
    <FormDrawer<ConfigValues>
      title="编辑配置"
      visible={visible}
      form={form}
      initialValues={{ name: agent.name, description: detail.description, model: detail.model, prompt: detail.prompt }}
      okText="保存"
      onClose={onClose}
      onSubmit={(values) => {
        updateAgent(agent.id, { name: values.name, updatedAt: currentTimestamp(), updatedBy: CURRENT_USER });
        updateAgentDetail(agent.id, { description: values.description, model: values.model, prompt: values.prompt });
        if (hosted) assignModelRoute(agent.id, values.model);
        globalMessage.ok("保存");
      }}
    >
      <Form.Item label="名称" field="name" rules={[{ required: true, message: "请输入名称" }]}>
        <Input maxLength={30} showWordLimit />
      </Form.Item>
      <Form.Item label="描述" field="description" rules={[{ required: true, message: "请输入描述" }]}>
        <Input.TextArea autoSize={{ minRows: 2, maxRows: 4 }} />
      </Form.Item>
      {hosted ? (
        <>
          <Form.Item label="模型" field="model" rules={[{ required: true }]}>
            <AgentModelSelect />
          </Form.Item>
          <Form.Item label="系统提示词" field="prompt" rules={[{ required: true, message: "请输入系统提示词" }]}>
            <Input.TextArea autoSize={{ minRows: 8, maxRows: 16 }} />
          </Form.Item>
        </>
      ) : null}
    </FormDrawer>
  );
}

function MemberOf({ agent, detail }: { agent: AgentRecord; detail: AgentDetail }) {
  const agents = useAgents();
  const claws = agents.filter((item) => item.kind === "claw");
  const members = claws.filter((claw) => detail.memberOf.includes(claw.id));
  const [picking, setPicking] = useState(false);
  const [selected, setSelected] = useState<string>();

  const add = () => {
    if (!selected) return;
    updateAgentDetail(agent.id, { memberOf: [...detail.memberOf, selected] });
    globalMessage.ok("添加");
    setPicking(false);
    setSelected(undefined);
  };

  return (
    <SectionCard
      title="哪些 Claw 可以派任务给它"
      extra={
        <Button type="secondary" onClick={() => setPicking(true)}>
          添加到 Claw
        </Button>
      }
    >
      {members.length ? (
        <ul>
          {members.map((claw) => (
            <li
              key={claw.id}
              className="flex items-center justify-between gap-4 border-t border-[color:var(--color-border-1)] py-2 first:border-t-0 first:pt-0 last:pb-0"
            >
              <AgentNameLink agent={claw} />
              <Button
                type="text"
                size="small"
                onClick={() => {
                  updateAgentDetail(agent.id, { memberOf: detail.memberOf.filter((id) => id !== claw.id) });
                  globalMessage.ok("移除");
                }}
              >
                移除
              </Button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-[14px] leading-[22px] text-[color:var(--color-text-3)]">
          还没有添加到 Claw。添加后，Claw 会按它的描述决定什么时候把任务交给它。
        </p>
      )}
      <Modal
        title="添加到 Claw"
        visible={picking}
        okText="添加"
        cancelText="取消"
        okButtonProps={{ disabled: !selected }}
        onOk={add}
        onCancel={() => setPicking(false)}
      >
        <Select value={selected} onChange={setSelected} placeholder="请选择 Claw">
          {claws
            .filter((claw) => !detail.memberOf.includes(claw.id))
            .map((claw) => (
              <Select.Option key={claw.id} value={claw.id}>
                {claw.name}
              </Select.Option>
            ))}
        </Select>
      </Modal>
    </SectionCard>
  );
}

function GatewayAccess({ agent }: { agent: AgentRecord }) {
  const gatewayKey = useAgentGatewayKey(agent.id);
  if (!gatewayKey) return null;

  return (
    <SectionCard
      title="能用哪些平台资源"
      description="它自己的模型、技能和文件都在本机，平台不改动。平台上的资源用它自己的接入凭证，通过资源网关访问。"
      extra={
        <Link
          href={gatewayKeyHref(gatewayKey.id, "access")}
          className="text-[14px] leading-[22px] text-[color:rgb(var(--primary-6))] no-underline"
        >
          设置资源
        </Link>
      }
    >
      <FieldList
        fields={[
          { label: "接入凭证", value: gatewayKey.name },
          { label: "能用的资源", value: summarizeGatewayScopes(gatewayKey.scopes) },
        ]}
      />
    </SectionCard>
  );
}

export function AgentOverviewTab({ agent, detail }: { agent: AgentRecord; detail: AgentDetail }) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const { runtime } = detail;
  const basics: Field[] = [
    { label: "类型", value: agentTypeLabel(agent) },
    { label: "运行位置", value: agent.location },
    { label: "创建人", value: agent.owner },
    { label: "更新时间", value: `${agent.updatedAt}（${agent.updatedBy}）` },
    { label: "描述", value: detail.description || undefined, wide: true },
  ];

  return (
    <div className="flex flex-col gap-4">
      <SectionCard
        title="基本信息"
        extra={
          <Button type="secondary" onClick={() => (detail.team ? router.push(`/agents/create/team?id=${agent.id}`) : setEditing(true))}>
            编辑
          </Button>
        }
      >
        <FieldList fields={basics} />
      </SectionCard>
      {agent.kind === "hosted" ? (
        <SectionCard title="能力">
          <FieldList
            fields={[
              { label: "模型", value: detail.model },
              { label: "技能", value: join(detail.skills) },
              { label: "连接器", value: join(detail.connectors) },
              { label: "凭证", value: join(detail.credentials) },
              {
                label: "系统提示词",
                value: <span className="whitespace-pre-line">{detail.prompt}</span>,
                wide: true,
              },
            ]}
          />
        </SectionCard>
      ) : null}
      {runtime ? <AgentEnvironment agent={agent} frameworkVersion={runtime.version} /> : null}
      {detail.team ? <TeamOverview team={detail.team} /> : null}
      {agent.kind === "local-cli" ? <GatewayAccess agent={agent} /> : null}
      {detail.team ? null : <MemberOf agent={agent} detail={detail} />}
      <EditConfigDrawer agent={agent} detail={detail} visible={editing} onClose={() => setEditing(false)} />
    </div>
  );
}
