"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Form, Input } from "@arco-design/web-react";
import { ConnectServiceForm, type ServiceConnection } from "@/components/agentos/agents/connect-service-form";
import { ConnectDeviceSteps, type ConnectedDevice } from "@/components/agentos/shared/connect-device-steps";
import { FormPage, FormSection } from "@/components/agentos/shared/form-page";
import { OptionCards } from "@/components/agentos/shared/option-cards";
import { FORM_PAGE_ARCO_CLASS, FORM_PAGE_FORM_STYLE } from "@/components/aiux/patterns/formPageLayout";
import { globalMessage } from "@/components/aiux/patterns/globalMessage";
import { AGENT_KINDS, type AgentKind } from "@/lib/agentos/agent-kinds";
import { addAgent, currentTimestamp, CURRENT_USER } from "@/lib/agentos/agent-store";
import type { AgentConnection } from "@/lib/mock/agentos/agent-details";
import { useCredentialVault } from "@/lib/mock/credential-vault";

const CONNECT_KINDS = (Object.keys(AGENT_KINDS) as AgentKind[]).filter((kind) => AGENT_KINDS[kind].entry === "connect");
const FRAMEWORKS = AGENT_KINDS["local-cli"].frameworks ?? [];

const LOCAL_CHECKS = ["接收任务", "返回执行过程", "远程审批", "中途停止"].map((name) => ({ name, supported: true }));

export function ConnectAgentPage() {
  const router = useRouter();
  const requested = useSearchParams().get("kind") as AgentKind | null;
  const [kind, setKind] = useState<AgentKind>(requested && CONNECT_KINDS.includes(requested) ? requested : "local-cli");
  const [framework, setFramework] = useState(FRAMEWORKS[0]?.key);
  const [device, setDevice] = useState<ConnectedDevice>();
  const [service, setService] = useState<ServiceConnection>();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const { credentials } = useCredentialVault();

  const connected = kind === "local-cli" ? Boolean(device) : Boolean(service);
  const selectedFramework = FRAMEWORKS.find((item) => item.key === framework);
  const back = () => router.push("/agents");

  const finish = () => {
    const id = `${kind}-${Date.now()}`;
    const updatedAt = currentTimestamp();
    const credentialName = credentials.find((item) => item.id === service?.credentialId)?.name;
    const connection: AgentConnection =
      kind === "local-cli" && device
        ? {
            protocol: "本机主动连接",
            credential: device.nodeName,
            lastSeen: updatedAt,
            nodeName: device.nodeName,
            workspaces: ["~/work"],
            confirmPolicy: "写操作前询问",
            bridgeVersion: device.bridgeVersion,
            checks: LOCAL_CHECKS,
          }
        : {
            endpoint: service?.endpoint,
            protocol: service?.protocol ?? "",
            credential: credentialName ?? "不需要",
            lastSeen: updatedAt,
            checks: service?.checks ?? [],
          };
    addAgent(
      {
        id,
        name: name.trim(),
        kind,
        framework: kind === "local-cli" ? framework : undefined,
        location: kind === "local-cli" ? (device?.nodeName ?? "") : "外部服务",
        health: "running",
        publish: "draft",
        owner: CURRENT_USER,
        updatedAt,
        updatedBy: CURRENT_USER,
        href: `/agents/${id}`,
      },
      {
        description: description.trim(),
        skills: [],
        connectors: [],
        credentials: credentialName ? [credentialName] : [],
        connection,
        memberOf: [],
      }
    );
    globalMessage.ok("纳管");
    router.push(`/agents/${id}`);
  };

  return (
    <FormPage maxWidth={880} title="纳管 Agent" backHref="/agents" okText="完成" okDisabled={!connected || !name.trim()} onOk={finish} onCancel={back}>
      <FormSection title="它是哪一类 Agent">
        <OptionCards
          ariaLabel="Agent 类别"
          options={CONNECT_KINDS.map((item) => ({
            value: item,
            title: AGENT_KINDS[item].label,
            description: AGENT_KINDS[item].description,
            disabled: !AGENT_KINDS[item].available,
          }))}
          value={kind}
          onChange={(value) => {
            setKind(value as AgentKind);
            setDevice(undefined);
            setService(undefined);
          }}
        />
      </FormSection>
      {kind === "local-cli" ? (
        <>
          <FormSection title="选择 Agent">
            <OptionCards
              ariaLabel="命令行 Agent"
              columns={4}
              options={FRAMEWORKS.map((item) => ({
                value: item.key,
                title: item.label,
                disabled: !item.available,
                badge: item.available ? undefined : "后续支持",
              }))}
              value={framework}
              onChange={setFramework}
            />
          </FormSection>
          <FormSection title="连接电脑或服务器">
            <ConnectDeviceSteps
              frameworkKey={framework ?? ""}
              frameworkLabel={selectedFramework?.label ?? ""}
              onConnected={(next) => {
                setDevice(next);
                setName((current) => current || `${selectedFramework?.label} · ${next.nodeName}`);
              }}
            />
          </FormSection>
        </>
      ) : (
        <FormSection title="连接服务">
          <Form layout="vertical" className={FORM_PAGE_ARCO_CLASS} style={FORM_PAGE_FORM_STYLE} requiredSymbol>
            <ConnectServiceForm
              key={kind}
              kind={kind === "a2a" ? "a2a" : "api"}
              onVerified={(next) => {
                setService(next);
                if (next) {
                  setName((current) => current || next.suggestedName);
                  setDescription((current) => current || next.description);
                }
              }}
            />
          </Form>
        </FormSection>
      )}
      {connected ? (
        <FormSection title="在平台上怎么显示">
          <Form layout="vertical" className={FORM_PAGE_ARCO_CLASS} style={FORM_PAGE_FORM_STYLE} requiredSymbol>
            <Form.Item label="名称" required>
              <Input value={name} onChange={setName} placeholder="请输入名称" maxLength={30} showWordLimit />
            </Form.Item>
            <Form.Item label="描述" extra="派任务时会参考这段描述">
              <Input.TextArea value={description} onChange={setDescription} placeholder="它擅长做什么" autoSize={{ minRows: 2, maxRows: 4 }} />
            </Form.Item>
          </Form>
        </FormSection>
      ) : null}
    </FormPage>
  );
}
