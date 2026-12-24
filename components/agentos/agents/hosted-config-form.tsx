"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Form, Grid, Input, Select } from "@arco-design/web-react";
import { EnvironmentSelect, requireEnvironment, type EnvironmentChoice } from "@/components/agentos/environments/environment-select";
import { AgentModelSelect } from "@/components/agentos/model-connections/model-fields";
import { CredentialSelect } from "@/components/agentos/shared/credential-select";
import { FormPage, FormSection } from "@/components/agentos/shared/form-page";
import { FORM_PAGE_ARCO_CLASS, FORM_PAGE_FORM_STYLE } from "@/components/aiux/patterns/formPageLayout";
import { globalMessage } from "@/components/aiux/patterns/globalMessage";
import { AGENT_KINDS } from "@/lib/agentos/agent-kinds";
import { currentTimestamp, CURRENT_USER, updateAgent, updateAgentDetail } from "@/lib/agentos/agent-store";
import type { AgentDetail } from "@/lib/mock/agentos/agent-details";
import type { AgentRecord } from "@/lib/mock/agentos/agents";
import { assignModelRoute } from "@/lib/mock/agentos/model-routes";
import { bindEnvironment, useEnvironmentState } from "@/lib/mock/agentos/environments";
import { useCredentialVault } from "@/lib/mock/credential-vault";

interface HostedAgentValues {
  framework: string;
  version: string;
  model: string;
  prompt: string;
  skills: string[];
  connectors: string[];
  environment: EnvironmentChoice;
}

/** 默认走路由，模型出问题时能自动换备选。 */
const DEFAULT_MODEL = "通用对话";

const FRAMEWORKS = AGENT_KINDS.hosted.frameworks ?? [];
const VERSIONS = [
  { value: "0.9.2", label: "0.9.2（推荐）" },
  { value: "0.9.1", label: "0.9.1" },
];
const SKILLS = ["标书合规检查", "文档解析", "测试用例生成", "代码仓库检索", "weather-forecast"];
const CONNECTORS = ["企业资质查询", "工单系统", "代码仓库", "OA 审批"];

/** 配置托管智能体：用什么框架和模型、有哪些能力、在哪个环境里运行。 */
export function HostedConfigForm({ agent, detail }: { agent: AgentRecord; detail: AgentDetail }) {
  const router = useRouter();
  const [form] = Form.useForm<HostedAgentValues>();
  const { credentials } = useCredentialVault();
  const binding = useEnvironmentState().bindings.find((item) => item.agentId === agent.id);
  /** 没动过就保留原来的凭证 */
  const [picked, setPicked] = useState<{ id?: string }>();
  const credentialId = picked ? picked.id : credentials.find((item) => detail.credentials.includes(item.name))?.id;
  const backHref = `/agents/${agent.id}`;

  const submit = async () => {
    let values: HostedAgentValues;
    try {
      values = await form.validate();
    } catch {
      return;
    }
    const credential = credentials.find((item) => item.id === credentialId);
    updateAgent(agent.id, { framework: values.framework, health: agent.health === "stopped" ? "running" : agent.health, updatedAt: currentTimestamp(), updatedBy: CURRENT_USER });
    updateAgentDetail(agent.id, {
      model: values.model,
      prompt: values.prompt,
      skills: values.skills ?? [],
      connectors: values.connectors ?? [],
      ...(picked ? { credentials: credential ? [credential.name] : [] } : {}),
      runtime: { version: values.version },
    });
    assignModelRoute(agent.id, values.model);
    bindEnvironment({ agentId: agent.id, ...values.environment });
    globalMessage.ok("保存");
    router.push(backHref);
  };

  return (
    <FormPage title={`配置「${agent.name}」`} backHref={backHref} okText="保存" onOk={() => void submit()} onCancel={() => router.push(backHref)}>
      <Form<HostedAgentValues>
        form={form}
        layout="vertical"
        className={FORM_PAGE_ARCO_CLASS}
        style={FORM_PAGE_FORM_STYLE}
        requiredSymbol
        initialValues={{
          framework: agent.framework ?? FRAMEWORKS[0]?.key,
          version: detail.runtime?.version ?? VERSIONS[0].value,
          model: detail.model ?? DEFAULT_MODEL,
          prompt: detail.prompt,
          skills: detail.skills,
          connectors: detail.connectors,
          environment: binding ? { environmentId: binding.environmentId, version: binding.version } : { environmentId: "env-general", version: "latest" },
        }}
      >
        <FormSection title="框架和模型">
          <Grid.Row gutter={16}>
            <Grid.Col span={8}>
              <Form.Item label="框架" field="framework" rules={[{ required: true }]}>
                <Select>
                  {FRAMEWORKS.map((framework) => (
                    <Select.Option key={framework.key} value={framework.key} disabled={!framework.available}>
                      {framework.label}
                    </Select.Option>
                  ))}
                </Select>
              </Form.Item>
            </Grid.Col>
            <Grid.Col span={8}>
              <Form.Item label="版本" field="version" rules={[{ required: true }]}>
                <Select options={VERSIONS} />
              </Form.Item>
            </Grid.Col>
            <Grid.Col span={8}>
              <Form.Item label="模型" field="model" rules={[{ required: true }]}>
                <AgentModelSelect />
              </Form.Item>
            </Grid.Col>
          </Grid.Row>
        </FormSection>
        <FormSection title="能力">
          <Form.Item label="系统提示词" field="prompt" rules={[{ required: true, message: "请输入系统提示词" }]}>
            <Input.TextArea placeholder="写清它的职责、步骤和不能做的事" autoSize={{ minRows: 5, maxRows: 12 }} />
          </Form.Item>
          <Form.Item label="技能" field="skills">
            <Select mode="multiple" placeholder="请选择技能" options={SKILLS} allowClear />
          </Form.Item>
          <Form.Item label="连接器" field="connectors">
            <Select mode="multiple" placeholder="请选择连接器" options={CONNECTORS} allowClear />
          </Form.Item>
          <Form.Item label="凭证" extra="运行时以环境变量提供给技能，日志里自动打码">
            <CredentialSelect value={credentialId} onChange={(id) => setPicked({ id })} />
          </Form.Item>
        </FormSection>
        <FormSection title="执行环境" description="规格、存储、依赖和能访问的网络都在环境里定。每个使用人一个沙箱，到期后重新拉起。">
          <Form.Item label="环境" field="environment" rules={[{ validator: requireEnvironment }]}>
            <EnvironmentSelect />
          </Form.Item>
        </FormSection>
      </Form>
    </FormPage>
  );
}
