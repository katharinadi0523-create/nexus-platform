"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Button, Checkbox, Input, Radio, Tag } from "@arco-design/web-react";
import { IconAttachment, IconSend } from "@arco-design/web-react/icon";
import { CredentialSelect } from "@/components/agentos/shared/credential-select";
import { OptionCards } from "@/components/agentos/shared/option-cards";
import { OUTPUT_LABEL, shortSummary, type CapabilityOutput } from "@/lib/agentos/api-capability";
import { isInternalHost, isWriteOperation, PETSTORE_DOC, WEATHER_DOC } from "@/lib/agentos/api-doc";
import { useCredentialVault } from "@/lib/mock/credential-vault";
import { AgentSay, AskCard, AskField, StepLine, UserSay } from "./conversation-parts";
import type { FromApi } from "./use-from-api";

const SAMPLES = [
  { label: "OpenWeather 天气接口文档", doc: WEATHER_DOC },
  { label: "Petstore 门店接口文档", doc: PETSTORE_DOC },
];

const LINK_CLASS = "text-[color:rgb(var(--primary-6))] hover:underline";

function ScopeStep({ flow }: { flow: FromApi }) {
  const doc = flow.doc!;
  return (
    <>
      <AgentSay>
        <p>
          读完了，一共 {doc.operations.length} 个接口，地址是 {doc.host}，在{isInternalHost(doc.host) ? "内网" : "公网"}。
        </p>
        {flow.step === "scope" ? (
          <AskCard
            footer={
              <Button type="primary" disabled={!flow.operations.length} onClick={flow.confirmScope}>
                确定
              </Button>
            }
          >
            <AskField label="要用哪几个接口？">
              <Checkbox.Group value={flow.operationIds} onChange={flow.setOperationIds} className="flex flex-col gap-2">
                {doc.operations.map((item) => (
                  <Checkbox key={item.id} value={item.id} className="!mr-0">
                    {shortSummary(item)}
                    {isWriteOperation(item) ? (
                      <Tag size="small" color="orange" className="ml-2">
                        会改数据
                      </Tag>
                    ) : null}
                    <span className="ml-2 font-mono text-[12px] text-[color:var(--color-text-3)]">
                      {item.method} {item.path}
                    </span>
                  </Checkbox>
                ))}
              </Checkbox.Group>
            </AskField>
            <AskField label="谁会用？">
              <Radio.Group value={flow.audience} onChange={flow.setAudience} direction="vertical">
                <Radio value="claw">只有 Claw</Radio>
                <Radio value="all">工作流或纳管的 Agent 也要用</Radio>
              </Radio.Group>
            </AskField>
          </AskCard>
        ) : null}
      </AgentSay>
      {flow.after("scope") ? (
        <UserSay>
          用这 {flow.operations.length} 个：{flow.operations.map(shortSummary).join("、")}。
          {flow.audience === "claw" ? "只有 Claw 用。" : "工作流或纳管的 Agent 也要用。"}
        </UserSay>
      ) : null}
    </>
  );
}

function OutputStep({ flow }: { flow: FromApi }) {
  if (!flow.advice) return null;
  const { output, reasons } = flow.advice;
  const other: CapabilityOutput = output === "skill" ? "connector" : "skill";
  const describe: Record<CapabilityOutput, string> = {
    skill: "一份说明加一个脚本，Claw 在沙箱里自己调用",
    connector: "平台代为调用，密钥不进沙箱，每个接口可以单独设置要不要先问",
  };
  return (
    <>
      <AgentSay>
        <p>建议做成{OUTPUT_LABEL[output]}：{reasons.join("；")}。</p>
        {flow.step === "output" ? (
          <AskCard
            footer={
              <Button type="primary" onClick={flow.confirmOutput}>
                做成{OUTPUT_LABEL[flow.output]}
              </Button>
            }
          >
            <OptionCards
              columns={1}
              ariaLabel="做成什么"
              value={flow.output}
              onChange={(value) => flow.setOutput(value as CapabilityOutput)}
              options={[output, other].map((value) => ({ value, title: OUTPUT_LABEL[value], description: describe[value], badge: value === output ? "推荐" : undefined }))}
            />
          </AskCard>
        ) : null}
      </AgentSay>
      {flow.after("output") ? <UserSay>做成{OUTPUT_LABEL[flow.output]}</UserSay> : null}
    </>
  );
}

function CredentialStep({ flow }: { flow: FromApi }) {
  const { credentials } = useCredentialVault();
  const auth = flow.doc?.auth;
  if (!auth) return null;
  const usage = flow.output;
  const matched = credentials.find((item) => item.status === "enabled" && (item.usage ?? "skill") === usage && item.fields.some((field) => field.envKey === auth.envKey));
  const picked = flow.credentialId ?? matched?.id;
  const pickedName = credentials.find((item) => item.id === flow.credentialId)?.name;
  return (
    <>
      <AgentSay>
        <p>
          这些接口要密钥，变量名用 <code className="font-mono text-[13px]">{auth.envKey}</code>。
          {matched ? "凭证管理里有一份能用的，已经选上。" : "凭证管理里还没有，新建一份就行。"}
          密钥不要发到对话里。
        </p>
        {flow.step === "credential" ? (
          <AskCard
            footer={
              <Button
                type="primary"
                disabled={!picked}
                onClick={() => {
                  flow.setCredentialId(picked);
                  flow.confirmCredential();
                }}
              >
                用这份凭证
              </Button>
            }
          >
            <CredentialSelect
              value={picked}
              onChange={flow.setCredentialId}
              usage={usage}
              usedFor={flow.name}
              defaults={{ name: `${flow.doc!.title.replace(/接口$/, "")}凭证`, envKey: auth.envKey, allowedDomain: flow.doc!.host }}
            />
          </AskCard>
        ) : null}
      </AgentSay>
      {flow.after("credential") ? <UserSay>用“{pickedName ?? "已选的凭证"}”</UserSay> : null}
    </>
  );
}

function BuildStep({ flow }: { flow: FromApi }) {
  const done = flow.after("building");
  const reads = flow.operations.filter((item) => item.trial).length;
  const rest = flow.operations.length - reads;
  return (
    <AgentSay>
      <div className="flex flex-col gap-1.5">
        <StepLine done>{flow.output === "skill" ? `写好 ${flow.files.length} 个文件` : `写好 ${flow.tools.length} 个工具`}</StepLine>
        <StepLine done={done}>
          {done ? [reads ? `试调 ${reads} 个接口，都通了` : "", rest ? `${rest} 个只检查了参数，没有实际调用` : ""].filter(Boolean).join("；") : "正在试调"}
        </StepLine>
      </div>
      {done ? <p>做好了，结果在右边。要改什么直接说，没问题就保存。</p> : null}
    </AgentSay>
  );
}

function SavedStep({ flow }: { flow: FromApi }) {
  return (
    <AgentSay>
      <p>
        {flow.output === "skill" ? (
          <>
            可以在
            <Link href="/skills-management" className={LINK_CLASS}>技能</Link>
            里查看和发布，或者到
            <Link href="/agents" className={LINK_CLASS}> Agent </Link>
            里打开一个 Claw，在“技能”里加上它。
          </>
        ) : (
          <>
            可以在
            <Link href="/mcp-management/custom" className={LINK_CLASS}>连接器</Link>
            里上架，上架后 Claw、工作流和纳管的 Agent 都能用。
          </>
        )}
      </p>
    </AgentSay>
  );
}

function Composer({ flow }: { flow: FromApi }) {
  const [text, setText] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);
  const waitingDoc = flow.step === "doc";
  const enabled = waitingDoc || flow.step === "ready" || flow.step === "saved";
  const send = () => {
    const value = text.trim();
    if (!value || !enabled) return;
    if (waitingDoc) flow.readDoc(value, value.length > 160 ? `${value.slice(0, 160)}…` : value);
    else flow.revise(value);
    setText("");
  };
  return (
    <div className="shrink-0 border-t border-[color:var(--yb-border-2)] p-4">
      <div className="rounded-[4px] border border-[color:var(--yb-border-3,var(--color-border-3))] bg-[color:var(--color-bg-2)] p-2 focus-within:border-[color:rgb(var(--primary-6))]">
        <Input.TextArea
          value={text}
          onChange={setText}
          disabled={!enabled}
          autoSize={{ minRows: 2, maxRows: 6 }}
          placeholder={waitingDoc ? "贴上接口文档、接口地址或 curl 命令，也可以放文件" : enabled ? `说说要改什么，例如：去掉${shortSummary(flow.operations[flow.operations.length - 1])}` : "先回答上面的问题"}
          className="!border-none !bg-transparent !shadow-none"
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
              event.preventDefault();
              send();
            }
          }}
        />
        <div className="mt-1 flex items-center justify-between">
          <input
            ref={fileRef}
            type="file"
            accept=".json,.yaml,.yml,.md,.txt"
            className="hidden"
            onChange={async (event) => {
              const file = event.target.files?.[0];
              event.target.value = "";
              if (file) flow.readDoc(await file.text(), file.name);
            }}
          />
          <Button type="text" size="small" icon={<IconAttachment />} disabled={!waitingDoc} onClick={() => fileRef.current?.click()}>
            放文件
          </Button>
          <Button type="primary" size="small" icon={<IconSend />} aria-label="发送" disabled={!enabled || !text.trim()} onClick={send} />
        </div>
      </div>
    </div>
  );
}

export function Conversation({ flow }: { flow: FromApi }) {
  const scrollRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const element = scrollRef.current;
    if (element) element.scrollTop = element.scrollHeight;
  }, [flow.step, flow.notes.length]);

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div ref={scrollRef} className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto p-4">
        {flow.doc ? (
          <>
            <UserSay>{flow.source}</UserSay>
            <ScopeStep flow={flow} />
            {flow.after("scope") ? <OutputStep flow={flow} /> : null}
            {flow.after("output") ? <CredentialStep flow={flow} /> : null}
            {flow.after("credential") ? <BuildStep flow={flow} /> : null}
          </>
        ) : (
          <AgentSay>
            <p>把接口文档给我，我来做成 Claw 能用的技能或连接器。格式不限，OpenAPI 文件、网页上复制的说明、curl 命令都行。</p>
            <div className="flex flex-wrap gap-2">
              {SAMPLES.map((sample) => (
                <Button key={sample.label} size="small" type="secondary" onClick={() => flow.readDoc(sample.doc.host, sample.label)}>
                  用示例：{sample.label}
                </Button>
              ))}
            </div>
          </AgentSay>
        )}
        {flow.notes.map((item) => (item.from === "user" ? <UserSay key={item.id}>{item.text}</UserSay> : <AgentSay key={item.id}>{item.text}</AgentSay>))}
        {flow.step === "saved" ? <SavedStep flow={flow} /> : null}
      </div>
      <Composer flow={flow} />
    </div>
  );
}
