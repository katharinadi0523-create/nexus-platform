"use client";

import { Button, Modal } from "@arco-design/web-react";
import { CapabilityList } from "@/components/agentos/agents/capability-list";
import { FieldList, type Field } from "@/components/agentos/shared/field-list";
import { SectionCard } from "@/components/agentos/shared/section-card";
import { globalMessage } from "@/components/aiux/patterns/globalMessage";
import { currentTimestamp, updateAgent, updateAgentDetail } from "@/lib/agentos/agent-store";
import type { AgentConnection } from "@/lib/mock/agentos/agent-details";
import type { AgentRecord } from "@/lib/mock/agentos/agents";

export function AgentConnectionTab({ agent, connection }: { agent: AgentRecord; connection: AgentConnection }) {
  const local = agent.kind === "local-cli";
  const fields: Field[] = [
    { label: "接入方式", value: connection.protocol },
    { label: "最近连接", value: connection.lastSeen },
    { label: local ? "接入凭证" : "调用凭证", value: connection.credential },
    ...(local
      ? [{ label: "桥接程序", value: connection.bridgeVersion }]
      : [{ label: "地址", value: connection.endpoint, wide: true }]),
  ];

  const retest = () => {
    if (agent.health === "offline") {
      globalMessage.fail("连接");
      return;
    }
    updateAgentDetail(agent.id, { connection: { ...connection, lastSeen: currentTimestamp() } });
    globalMessage.ok("测试");
  };

  const revoke = () =>
    Modal.confirm({
      title: "停用这份接入凭证？",
      content: "停用后立即断开，平台不能再给它派任务。要重新接入，需要生成新的凭证并写到那台机器上。",
      okText: "停用",
      okButtonProps: { status: "danger" },
      cancelText: "取消",
      onOk: () => {
        updateAgent(agent.id, { health: "offline" });
        globalMessage.ok("停用");
      },
    });

  return (
    <div className="flex flex-col gap-4">
      <SectionCard
        title="连接"
        extra={
          <div className="flex items-center gap-2">
            <Button type="secondary" onClick={retest}>
              测试连接
            </Button>
            {local ? (
              <Button type="secondary" status="danger" disabled={agent.health === "offline"} onClick={revoke}>
                停用凭证
              </Button>
            ) : null}
          </div>
        }
      >
        <FieldList fields={fields} />
      </SectionCard>
      {local ? (
        <SectionCard title="本机设置" description="写在那台机器的配置文件里，这里只能看。修改后重启桥接程序生效。">
          <FieldList
            fields={[
              { label: "名称", value: connection.nodeName },
              { label: "操作确认", value: connection.confirmPolicy },
              { label: "可用目录", value: connection.workspaces?.join("、"), wide: true },
            ]}
          />
        </SectionCard>
      ) : null}
      <SectionCard title="实测能力" description="接入时逐项测试得出，不支持的能力在派任务时不会出现。">
        <CapabilityList checks={connection.checks} />
      </SectionCard>
    </div>
  );
}
