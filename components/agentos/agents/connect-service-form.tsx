"use client";

import { useState } from "react";
import { Button, Form, Input, Select } from "@arco-design/web-react";
import { CapabilityList } from "@/components/agentos/agents/capability-list";
import { CredentialSelect } from "@/components/agentos/shared/credential-select";
import type { CapabilityCheck } from "@/lib/mock/agentos/agent-details";

export interface ServiceConnection {
  endpoint: string;
  protocol: string;
  credentialId?: string;
  suggestedName: string;
  description: string;
  checks: CapabilityCheck[];
}

interface AdapterOption {
  value: string;
  label: string;
  placeholder: string;
  checks: CapabilityCheck[];
}

const A2A_CHECKS: CapabilityCheck[] = [
  { name: "发送任务", supported: true },
  { name: "流式返回", supported: true },
  { name: "多轮对话", supported: true },
  { name: "中途停止", supported: false, note: "对方没有实现，停止后只是不再接收结果" },
];

/** API Agent 的适配插件。支持新的接口类型时在这里加一条。 */
const ADAPTERS: AdapterOption[] = [
  {
    value: "openai",
    label: "OpenAI 兼容接口",
    placeholder: "https://api.example.com/v1/chat/completions",
    checks: [
      { name: "发送任务", supported: true },
      { name: "流式返回", supported: true },
      { name: "多轮对话", supported: true },
      { name: "中途停止", supported: false },
    ],
  },
  {
    value: "dify",
    label: "Dify 应用",
    placeholder: "https://dify.example.com/v1/chat-messages",
    checks: [
      { name: "发送任务", supported: true },
      { name: "流式返回", supported: true },
      { name: "多轮对话", supported: true },
      { name: "中途停止", supported: true },
    ],
  },
  {
    value: "http",
    label: "自定义 HTTP 接口",
    placeholder: "https://service.example.com/agent/run",
    checks: [
      { name: "发送任务", supported: true },
      { name: "流式返回", supported: false, note: "结果一次性返回" },
      { name: "多轮对话", supported: false, note: "每次都是新的请求" },
      { name: "中途停止", supported: false },
    ],
  },
];

function isHttpUrl(value: string) {
  try {
    return ["http:", "https:"].includes(new URL(value).protocol);
  } catch {
    return false;
  }
}

/** 接入 A2A Agent 或 API Agent：填地址和凭证，平台实际测一遍能力。 */
export function ConnectServiceForm({
  kind,
  onVerified,
}: {
  kind: "a2a" | "api";
  onVerified: (connection: ServiceConnection | undefined) => void;
}) {
  const [adapter, setAdapter] = useState(ADAPTERS[0].value);
  const [endpoint, setEndpoint] = useState("");
  const [credentialId, setCredentialId] = useState<string>();
  const [error, setError] = useState<string>();
  const [checking, setChecking] = useState(false);
  const [checks, setChecks] = useState<CapabilityCheck[]>();
  const selected = ADAPTERS.find((item) => item.value === adapter) ?? ADAPTERS[0];

  const reset = () => {
    setChecks(undefined);
    onVerified(undefined);
  };

  const verify = () => {
    if (!isHttpUrl(endpoint)) {
      setError("请输入以 http:// 或 https:// 开头的地址");
      return;
    }
    setError(undefined);
    setChecking(true);
    window.setTimeout(() => {
      const result = kind === "a2a" ? A2A_CHECKS : selected.checks;
      setChecking(false);
      setChecks(result);
      onVerified({
        endpoint,
        protocol: kind === "a2a" ? "A2A 1.0" : selected.label,
        credentialId,
        suggestedName: kind === "a2a" ? "合同审核 Agent" : "",
        description: kind === "a2a" ? "审核合同条款，标出风险和缺失的内容。" : "",
        checks: result,
      });
    }, 1200);
  };

  return (
    <>
      {kind === "api" ? (
        <Form.Item label="适配插件" required extra="把对方的接口转换成平台能派任务的形式">
          <Select
            value={adapter}
            onChange={(value) => {
              setAdapter(value);
              reset();
            }}
            options={ADAPTERS.map(({ value, label }) => ({ value, label }))}
          />
        </Form.Item>
      ) : null}
      <Form.Item
        label={kind === "a2a" ? "Agent Card 地址" : "接口地址"}
        required
        validateStatus={error ? "error" : undefined}
        help={error}
      >
        <Input
          value={endpoint}
          onChange={(value) => {
            setEndpoint(value);
            reset();
          }}
          placeholder={kind === "a2a" ? "https://agent.example.com/.well-known/agent-card.json" : selected.placeholder}
        />
      </Form.Item>
      <Form.Item label="凭证" extra="对方不需要鉴权时可以不选">
        <CredentialSelect value={credentialId} onChange={setCredentialId} usage="agent" />
      </Form.Item>
      <Form.Item>
        <Button type="secondary" loading={checking} onClick={verify}>
          {kind === "a2a" ? "读取并测试" : "试调"}
        </Button>
      </Form.Item>
      {checks ? (
        <Form.Item label="实测结果">
          <CapabilityList checks={checks} />
        </Form.Item>
      ) : null}
    </>
  );
}
