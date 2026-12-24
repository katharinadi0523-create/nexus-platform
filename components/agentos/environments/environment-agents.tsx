"use client";

import { useState } from "react";
import { Alert, Link as ArcoLink, Modal, Select } from "@arco-design/web-react";
import { AgentKindBadge, AgentNameLink } from "@/components/agentos/shared/agent-fields";
import { DataTable } from "@/components/agentos/shared/data-table";
import { globalMessage } from "@/components/aiux/patterns/globalMessage";
import { useAgents } from "@/lib/agentos/agent-store";
import {
  latestReady,
  resolveVersion,
  setBindingVersion,
  useEnvironmentState,
  type EnvironmentRecord,
} from "@/lib/mock/agentos/environments";

export function EnvironmentAgents({ env }: { env: EnvironmentRecord }) {
  const agents = useAgents();
  const { bindings } = useEnvironmentState();
  const [editingId, setEditingId] = useState<string>();
  const [version, setVersion] = useState<number | "latest">("latest");

  const rows = bindings
    .filter((item) => item.environmentId === env.id)
    .flatMap((binding) => {
      const agent = agents.find((item) => item.id === binding.agentId);
      return agent ? [{ binding, agent }] : [];
    });
  const editing = rows.find((row) => row.agent.id === editingId);
  const versioned = env.versions.length > 0;
  const latest = latestReady(env);

  return (
    <>
      <Alert
        type="info"
        content={
          versioned
            ? "换版本后，使用人下次开始会话就用新版本的沙箱，进行中的会话继续用原来的。新版本有问题时，在这里换回旧版本就行。"
            : "在智能体的配置里选择这个环境，就会出现在这里。"
        }
      />
      <DataTable
        rows={rows}
        rowKey={(row) => row.agent.id}
        searchPlaceholder="搜索智能体"
        searchText={(row) => row.agent.name}
        scrollX={760}
        columns={[
          { title: "智能体", width: 200, render: (_, row) => <AgentNameLink agent={row.agent} /> },
          { title: "类型", width: 160, render: (_, row) => <AgentKindBadge agent={row.agent} /> },
          { title: "负责人", width: 100, render: (_, row) => row.agent.owner },
          ...(versioned
            ? [
                {
                  title: "使用版本",
                  width: 180,
                  render: (_: unknown, row: (typeof rows)[number]) => {
                    const current = resolveVersion(env, row.binding);
                    return `${current ? `v${current}` : "—"}，${row.binding.version === "latest" ? "跟随最新" : "固定"}`;
                  },
                },
                {
                  title: "操作",
                  width: 120,
                  fixed: "right" as const,
                  render: (_: unknown, row: (typeof rows)[number]) => (
                    <span className="service-manage-actions inline-flex items-center gap-3">
                      <ArcoLink
                        onClick={() => {
                          setVersion(row.binding.version);
                          setEditingId(row.agent.id);
                        }}
                      >
                        更换版本
                      </ArcoLink>
                    </span>
                  ),
                },
              ]
            : []),
        ]}
      />
      <Modal
        title={editing ? `更换「${editing.agent.name}」的环境版本` : ""}
        visible={Boolean(editing)}
        okText="确定"
        cancelText="取消"
        onCancel={() => setEditingId(undefined)}
        onOk={() => {
          if (editing) setBindingVersion(editing.agent.id, version);
          setEditingId(undefined);
          globalMessage.ok("更换");
        }}
      >
        <Select aria-label="环境版本" value={version} onChange={setVersion}>
          <Select.Option value="latest">跟随最新{latest ? `（现在是 v${latest.version}）` : ""}</Select.Option>
          {env.versions
            .filter((item) => item.status === "ready" || item.version === editing?.binding.version)
            .map((item) => (
              <Select.Option key={item.version} value={item.version}>
                v{item.version}
                <span className="ml-2 text-[12px] text-[color:var(--color-text-3)]">{item.note}</span>
              </Select.Option>
            ))}
        </Select>
        <p className="mt-2 text-[14px] leading-[22px] text-[color:var(--color-text-3)]">
          正式使用的智能体建议固定版本，避免环境更新后行为变化。
        </p>
      </Modal>
    </>
  );
}
