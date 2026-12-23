"use client";

import { useState } from "react";
import Link from "next/link";
import { Button, Modal } from "@arco-design/web-react";
import { EnvironmentSelect, type EnvironmentChoice } from "@/components/agentos/environments/environment-select";
import { FieldList } from "@/components/agentos/shared/field-list";
import { SectionCard } from "@/components/agentos/shared/section-card";
import { globalMessage } from "@/components/aiux/patterns/globalMessage";
import { bindEnvironment, OUTBOUND_LABEL, resolveVersion, useEnvironmentState } from "@/lib/mock/agentos/environments";
import type { AgentRecord } from "@/lib/mock/agentos/agents";

/** 智能体在哪个环境里运行，可以在这里换。 */
export function AgentEnvironment({ agent, frameworkVersion }: { agent: AgentRecord; frameworkVersion: string }) {
  const { environments, bindings } = useEnvironmentState();
  const [choice, setChoice] = useState<EnvironmentChoice>();
  const binding = bindings.find((item) => item.agentId === agent.id);
  const env = environments.find((item) => item.id === binding?.environmentId);
  const version = env && binding ? resolveVersion(env, binding) : undefined;
  const config = env?.versions.find((item) => item.version === version)?.config;

  return (
    <SectionCard
      title="运行"
      extra={
        <Button type="secondary" onClick={() => setChoice({ environmentId: binding?.environmentId ?? "", version: binding?.version ?? "latest" })}>
          更换环境
        </Button>
      }
    >
      <FieldList
        fields={[
          { label: "框架版本", value: frameworkVersion },
          {
            label: "执行环境",
            value: env ? (
              <Link href={`/environments/${env.id}`} className="text-[color:rgb(var(--primary-6))] no-underline">
                {env.name}
              </Link>
            ) : undefined,
          },
          { label: "环境版本", value: version ? `v${version}，${binding?.version === "latest" ? "跟随最新" : "固定"}` : undefined },
          { label: "规格", value: config ? `${config.spec}，${config.storage}` : undefined },
          { label: "运行时网络", value: config ? OUTBOUND_LABEL[config.outbound] : undefined },
        ]}
      />
      <Modal
        title={`更换「${agent.name}」的执行环境`}
        visible={Boolean(choice)}
        okText="确定"
        cancelText="取消"
        okButtonProps={{ disabled: !choice?.environmentId }}
        onCancel={() => setChoice(undefined)}
        onOk={() => {
          if (choice) bindEnvironment({ agentId: agent.id, ...choice });
          setChoice(undefined);
          globalMessage.ok("更换");
        }}
      >
        <EnvironmentSelect value={choice?.environmentId ? choice : undefined} onChange={setChoice} />
        <p className="mt-3 text-[14px] leading-[22px] text-[color:var(--color-text-3)]">只影响之后新开的会话，进行中的会话继续用原来的环境。</p>
      </Modal>
    </SectionCard>
  );
}
