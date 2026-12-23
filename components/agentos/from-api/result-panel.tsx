"use client";

import { useState } from "react";
import { Input, Select, Table, Tabs, Tag } from "@arco-design/web-react";
import { FieldList } from "@/components/agentos/shared/field-list";
import { PageLevelEmpty } from "@/components/aiux/components/PageLevelEmpty";
import { SkillFilePreview } from "@/components/skill-ai-edit/skill-file-preview";
import { OUTPUT_LABEL, type ConnectorTool } from "@/lib/agentos/api-capability";
import type { ApiOperation } from "@/lib/agentos/api-doc";
import { PERMISSION_ACTIONS } from "@/lib/agentos/permission-rules";
import { useCredentialVault } from "@/lib/mock/credential-vault";
import { cn } from "@/lib/utils";
import { isValidCapabilityName, type FromApi } from "./use-from-api";

function SkillFiles({ flow }: { flow: FromApi }) {
  const [path, setPath] = useState("SKILL.md");
  const file = flow.files.find((item) => item.path === path) ?? flow.files[0];
  return (
    <div className="flex h-full min-h-0">
      <nav aria-label="技能文件" className="w-[180px] shrink-0 overflow-y-auto border-r border-[color:var(--yb-border-2)] p-2">
        {flow.files.map((item) => (
          <button
            key={item.path}
            type="button"
            aria-current={item.path === file.path}
            onClick={() => setPath(item.path)}
            className={cn(
              "block w-full truncate rounded-[4px] px-3 py-1.5 text-left text-[13px] leading-[22px]",
              item.path === file.path
                ? "bg-[color:rgb(var(--primary-1))] text-[color:rgb(var(--primary-6))]"
                : "text-[color:var(--color-text-2)] hover:bg-[color:var(--color-fill-1)]"
            )}
          >
            {item.path}
          </button>
        ))}
      </nav>
      <div className="min-w-0 flex-1 overflow-auto">
        <SkillFilePreview path={file.path} content={file.content} />
      </div>
    </div>
  );
}

function ConnectorTools({ flow }: { flow: FromApi }) {
  return (
    <div className="h-full overflow-auto p-4">
      <Table<ConnectorTool>
        className="service-manage-table"
        border={false}
        pagination={false}
        rowKey="name"
        data={flow.tools}
        scroll={{ x: 560 }}
        columns={[
          {
            title: "工具",
            render: (_: unknown, tool) => (
              <div className="min-w-0 py-1">
                <div className="font-mono text-[13px] text-[color:var(--color-text-1)]">{tool.name}</div>
                <div className="text-[13px] leading-[20px] text-[color:var(--color-text-3)]">{tool.description}</div>
              </div>
            ),
          },
          { title: "参数", width: 170, render: (_: unknown, tool) => <div className="text-[13px] leading-[20px]">{tool.params.length ? tool.params.map((param) => <div key={param}>{param}</div>) : "不需要"}</div> },
          {
            title: "调用前",
            width: 132,
            render: (_: unknown, tool) => (
              <Select size="small" value={tool.approval} aria-label={`${tool.name} 调用前`} onChange={(value) => flow.setApproval(tool.name, value)}>
                {PERMISSION_ACTIONS.map((action) => (
                  <Select.Option key={action.value} value={action.value}>
                    {action.label}
                  </Select.Option>
                ))}
              </Select>
            ),
          },
        ]}
      />
    </div>
  );
}

function TrialResults({ operations }: { operations: ApiOperation[] }) {
  return (
    <ul className="flex h-full flex-col gap-3 overflow-auto p-4">
      {operations.map((item) => (
        <li key={item.id} className="rounded-[4px] border border-[color:var(--yb-border-2)] p-3">
          <div className="flex items-center justify-between gap-3 text-[14px] leading-[22px]">
            <span className="min-w-0 truncate font-semibold text-[color:var(--color-text-1)]">{item.summary}</span>
            {item.trial ? (
              <Tag size="small" color="green" className="shrink-0">
                {item.trial.status} · {item.trial.ms} ms
              </Tag>
            ) : (
              <Tag size="small" className="shrink-0">
                没有实际调用
              </Tag>
            )}
          </div>
          <div className="mt-1 font-mono text-[12px] leading-[18px] break-all text-[color:var(--color-text-3)]">
            {item.method} {item.path}
            {item.trial?.request ? ` · ${item.trial.request}` : ""}
          </div>
          {item.trial ? (
            <pre className="mt-2 overflow-x-auto rounded-[4px] bg-[color:var(--color-fill-1)] px-3 py-2 font-mono text-[12px] leading-[18px] whitespace-pre-wrap text-[color:var(--color-text-2)]">{item.trial.response}</pre>
          ) : (
            <p className="mt-2 text-[13px] leading-[20px] text-[color:var(--color-text-3)]">{item.method === "GET" ? "只检查了参数。" : "会改数据，只检查了参数。"}</p>
          )}
        </li>
      ))}
    </ul>
  );
}

/** 右边：做出来的技能或连接器。 */
export function ResultPanel({ flow }: { flow: FromApi }) {
  const { credentials } = useCredentialVault();
  const [tab, setTab] = useState("content");
  if (!flow.after("credential")) {
    return (
      <div className="flex h-full items-center justify-center">
        <PageLevelEmpty description="做好的技能或连接器会显示在这里" />
      </div>
    );
  }
  const isSkill = flow.output === "skill";
  const credential = credentials.find((item) => item.id === flow.credentialId);
  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="shrink-0 px-4 pt-4">
        <FieldList
          columns={2}
          labelWidth={72}
          fields={[
            {
              label: "名称",
              value: (
                <Input
                  size="small"
                  value={flow.name}
                  onChange={flow.setName}
                  aria-label="名称"
                  error={!isValidCapabilityName(flow.name)}
                  disabled={flow.step === "saved"}
                  title="小写字母、数字和连字符，字母开头"
                />
              ),
            },
            { label: "类型", value: OUTPUT_LABEL[flow.output] },
            { label: "接口地址", value: flow.doc?.host },
            { label: "凭证", value: credential?.name ?? "不需要" },
          ]}
        />
      </div>
      <Tabs className="mt-2 shrink-0" activeTab={tab} onChange={setTab}>
        <Tabs.TabPane key="content" title={isSkill ? "文件" : "工具"} />
        <Tabs.TabPane key="trial" title="试调结果" />
      </Tabs>
      <div className="min-h-0 flex-1">
        {tab === "trial" ? (
          flow.after("building") ? <TrialResults operations={flow.operations} /> : <PageLevelEmpty description="正在试调" />
        ) : isSkill ? (
          <SkillFiles flow={flow} />
        ) : (
          <ConnectorTools flow={flow} />
        )}
      </div>
    </div>
  );
}
