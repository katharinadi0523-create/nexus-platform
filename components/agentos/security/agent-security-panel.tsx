"use client";

import { useState } from "react";
import Link from "next/link";
import { Button, Modal } from "@arco-design/web-react";
import { PermissionSettings } from "@/components/agentos/shared/permission-settings";
import { SectionCard } from "@/components/agentos/shared/section-card";
import { globalMessage } from "@/components/aiux/patterns/globalMessage";
import { clonePermissionConfig, type PermissionConfig } from "@/lib/agentos/permission-rules";
import { resetAgentPolicy, saveAgentPolicy, useSecurityPolicies } from "@/lib/agentos/security-store";

/** 单个 Agent 的安全设置：默认沿用本空间，单独设置后只能更严。 */
export function AgentSecurityPanel({ agentId, agentName }: { agentId: string; agentName: string }) {
  const { space, agents } = useSecurityPolicies();
  const saved = agents[agentId]?.config;
  const [draft, setDraft] = useState<PermissionConfig>();
  const [invalid, setInvalid] = useState(false);
  const value = draft ?? saved;

  const reset = () =>
    Modal.confirm({
      title: "改回沿用本空间",
      content: `“${agentName}”单独设置的规则会清除，之后按本空间的默认策略。`,
      okText: "确定",
      onOk: () => {
        resetAgentPolicy(agentId);
        setDraft(undefined);
        globalMessage.ok("设置");
      },
    });

  return (
    <SectionCard
      title="安全设置"
      description="动文件、执行命令、调用工具、访问网络时，哪些直接做，哪些先问，哪些不许做。没有人在线时，要问的直接拒绝。"
      extra={
        value ? (
          <div className="flex items-center gap-2">
            {saved ? (
              <Button type="secondary" onClick={reset}>
                改回沿用本空间
              </Button>
            ) : null}
            {draft ? (
              <Button type="secondary" onClick={() => setDraft(undefined)}>
                取消
              </Button>
            ) : null}
            <Button
              type="primary"
              disabled={!draft || invalid}
              onClick={() => {
                if (!draft) return;
                saveAgentPolicy(agentId, draft);
                setDraft(undefined);
                globalMessage.ok("保存");
              }}
            >
              保存
            </Button>
          </div>
        ) : (
          <Button type="primary" onClick={() => setDraft(clonePermissionConfig(space))}>
            单独设置
          </Button>
        )
      }
    >
      {!value ? (
        <p className="mb-4 text-[14px] leading-[22px] text-[color:var(--color-text-2)]">
          现在沿用
          <Link href="/security" className="ml-1 text-[color:rgb(var(--primary-6))] hover:underline">
            本空间的默认策略
          </Link>
          ，下面只能看。
        </p>
      ) : null}
      <PermissionSettings value={value ?? space} onChange={setDraft} readOnly={!value} showApprovalMode={Boolean(value)} inherited={space} onValidationChange={setInvalid} />
    </SectionCard>
  );
}
