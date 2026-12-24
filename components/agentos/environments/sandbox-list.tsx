"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Drawer, Link as ArcoLink, Modal } from "@arco-design/web-react";
import { DataTable } from "@/components/agentos/shared/data-table";
import { FieldList } from "@/components/agentos/shared/field-list";
import { TableColumnFilterTitle } from "@/components/aiux/components/TableColumnFilterTitle";
import { TableEllipsisCell } from "@/components/aiux/components/TableEllipsisCell";
import { FORM_DRAWER_ARCO_CLASS, FORM_DRAWER_WIDTH } from "@/components/aiux/patterns/formPageLayout";
import { globalMessage } from "@/components/aiux/patterns/globalMessage";
import { useAgents } from "@/lib/agentos/agent-store";
import {
  SANDBOX_STATUS_LABEL,
  stopSandbox,
  useEnvironmentState,
  type SandboxRecord,
} from "@/lib/mock/agentos/environments";
import { EnvironmentLink, SandboxStatusDot } from "./environment-fields";

const percent = (value?: number) => (value === undefined ? "—" : `${value}%`);

/** 沙箱实例，每个使用人一个。传 environmentId 时只看一个环境的。 */
export function SandboxList({ environmentId }: { environmentId?: string }) {
  const router = useRouter();
  const agents = useAgents();
  const { sandboxes, environments } = useEnvironmentState();
  const [status, setStatus] = useState<string | null>(null);
  const [openId, setOpenId] = useState<string>();

  const rows = useMemo(
    () =>
      sandboxes.filter(
        (item) => (!environmentId || item.environmentId === environmentId) && (!status || item.status === status)
      ),
    [sandboxes, environmentId, status]
  );
  const sessionTexts = (item: SandboxRecord) =>
    item.sessions.map(({ agentId, title }) => `${agents.find((agent) => agent.id === agentId)?.name ?? "—"}：${title}`);
  const environmentOf = (item: SandboxRecord) => environments.find((env) => env.id === item.environmentId);
  const versionOf = (item: SandboxRecord) => (item.version ? `v${item.version}` : "");
  const opened = sandboxes.find((item) => item.id === openId);

  const confirmStop = (item: SandboxRecord) => {
    Modal.confirm({
      title: `确定要终止沙箱「${item.id}」吗？`,
      content: `${item.sessions.length > 0 ? `${item.user}正在进行的 ${item.sessions.length} 个会话会中断，` : ""}沙箱里还没保存到存储的文件会丢失。${item.user}下次使用时会重新拉起一个。`,
      okText: "确定",
      cancelText: "取消",
      onOk: () => {
        stopSandbox(item.id);
        globalMessage.ok("终止");
      },
    });
  };

  return (
    <>
      <DataTable
        rows={rows}
        rowKey={(item) => item.id}
        searchPlaceholder="搜索沙箱、使用人或会话"
        searchText={(item) => `${item.id} ${item.user} ${sessionTexts(item).join(" ")}`}
        scrollX={environmentId ? 970 : 1130}
        columns={[
          { title: "沙箱", width: 110, dataIndex: "id" },
          { title: "使用人", width: 90, dataIndex: "user" },
          {
            title: "进行中的会话",
            width: 220,
            render: (_, item) => {
              const texts = sessionTexts(item);
              if (texts.length === 0) return "—";
              return (
                <TableEllipsisCell tooltip={texts.join("；")}>
                  {texts.length > 1 ? `${texts.length} 个，${texts[0]}` : texts[0]}
                </TableEllipsisCell>
              );
            },
          },
          ...(environmentId
            ? [{ title: "版本", width: 70, render: (_: unknown, item: SandboxRecord) => versionOf(item) || "—" }]
            : [
                {
                  title: "环境和版本",
                  width: 170,
                  render: (_: unknown, item: SandboxRecord) => {
                    const env = environmentOf(item);
                    return env ? (
                      <span className="inline-flex items-center gap-2">
                        <EnvironmentLink env={env} />
                        {versionOf(item)}
                      </span>
                    ) : (
                      "—"
                    );
                  },
                },
              ]),
          {
            title: (
              <TableColumnFilterTitle
                title="状态"
                options={Object.entries(SANDBOX_STATUS_LABEL).map(([value, label]) => ({ value, label }))}
                value={status}
                onChange={setStatus}
              />
            ),
            width: 110,
            render: (_, item) => <SandboxStatusDot status={item.status} />,
          },
          { title: "CPU", width: 70, render: (_, item) => percent(item.cpu) },
          { title: "内存", width: 70, render: (_, item) => percent(item.memory) },
          { title: "到期时间", width: 160, dataIndex: "expiresAt" },
          {
            title: "操作",
            width: 180,
            fixed: "right",
            render: (_, item) => (
              <span className="service-manage-actions inline-flex items-center gap-3">
                <ArcoLink onClick={() => setOpenId(item.id)}>日志</ArcoLink>
                <ArcoLink
                  onClick={() => {
                    const agentId = item.sessions[0]?.agentId;
                    const name = agents.find((agent) => agent.id === agentId)?.name;
                    router.push(name ? `/trace?agent=${encodeURIComponent(name)}` : "/trace");
                  }}
                >
                  链路追踪
                </ArcoLink>
                <ArcoLink status="error" disabled={item.status === "recycled"} onClick={() => confirmStop(item)}>
                  终止
                </ArcoLink>
              </span>
            ),
          },
        ]}
      />
      <Drawer
        className={FORM_DRAWER_ARCO_CLASS}
        width={FORM_DRAWER_WIDTH}
        title={opened ? `沙箱 ${opened.id}` : ""}
        visible={Boolean(opened)}
        footer={null}
        onCancel={() => setOpenId(undefined)}
      >
        {opened ? (
          <div className="flex flex-col gap-6">
            <FieldList
              columns={1}
              fields={[
                { label: "使用人", value: opened.user },
                { label: "进行中的会话", value: sessionTexts(opened).join("；") || undefined },
                { label: "环境", value: [environmentOf(opened)?.name, versionOf(opened)].filter(Boolean).join(" ") },
                { label: "状态", value: <SandboxStatusDot status={opened.status} /> },
                { label: "启动时间", value: opened.startedAt },
                { label: opened.status === "recycled" ? "回收时间" : "到期时间", value: opened.expiresAt },
              ]}
            />
            <section>
              <h3 className="mb-2 text-[14px] leading-[22px] font-semibold text-[color:var(--color-text-1)]">运行日志</h3>
              <pre className="overflow-x-auto rounded-[4px] bg-[color:var(--color-fill-2)] p-3 font-mono text-[13px] leading-[20px] text-[color:var(--color-text-1)]">
                {opened.logs.join("\n")}
              </pre>
            </section>
          </div>
        ) : null}
      </Drawer>
    </>
  );
}
