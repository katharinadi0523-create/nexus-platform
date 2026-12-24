"use client";

import { useState } from "react";
import Link from "next/link";
import { Button, Drawer, Select } from "@arco-design/web-react";
import { evaluationActions, useEvaluationState } from "@/components/agentos/evaluation/store";
import { FieldList } from "@/components/agentos/shared/field-list";
import { FORM_DRAWER_ARCO_CLASS, FORM_DRAWER_WIDTH_MD } from "@/components/aiux/patterns/formPageLayout";
import { globalMessage } from "@/components/aiux/patterns/globalMessage";
import { ISSUE_STATE_LABEL, setIssueState, type IssueState } from "@/lib/agentos/skill-insight";
import { findAgent } from "@/lib/mock/agentos/agents";
import type { SkillIssue } from "@/lib/mock/agentos/skill-usage";

const titleClass = "mb-2 text-[16px] leading-6 font-semibold text-[color:var(--color-text-1)]";
const textClass = "text-[14px] leading-[22px] text-[color:var(--color-text-2)]";
const linkClass = "text-[14px] leading-[22px] text-[color:rgb(var(--primary-6))]";

function IssueBody({ issue, state }: { issue: SkillIssue; state: IssueState }) {
  const { datasets } = useEvaluationState();
  const [datasetId, setDatasetId] = useState(datasets.some((item) => item.id === issue.datasetId) ? issue.datasetId : undefined);
  const dataset = datasets.find((item) => item.id === datasetId);
  const added = (input: string) => dataset?.cases.some((item) => item.input === input) ?? false;

  return (
    <div className="flex flex-col gap-6">
      <FieldList
        fields={[
          { label: "状态", value: ISSUE_STATE_LABEL[state] },
          { label: "出现版本", value: issue.version },
          { label: "首次出现", value: issue.firstSeen },
          { label: "最近出现", value: issue.lastSeen },
        ]}
      />
      <section>
        <h3 className={titleClass}>现象</h3>
        <p className={textClass}>{issue.symptom}</p>
      </section>
      <section>
        <h3 className={titleClass}>可能的原因</h3>
        <p className={textClass}>{issue.cause}</p>
      </section>
      <section>
        <h3 className={titleClass}>修改建议</h3>
        <ul className="flex flex-col gap-2">
          {issue.suggestions.map((item) => (
            <li key={item.text} className={textClass}>
              <span className="mr-2 rounded-[4px] bg-[color:var(--color-fill-2)] px-1.5 py-0.5 text-[12px] text-[color:var(--color-text-2)]">{item.file}</span>
              {item.text}
            </li>
          ))}
        </ul>
      </section>
      <section>
        <div className="mb-2 flex items-center justify-between gap-4">
          <h3 className="text-[16px] leading-6 font-semibold text-[color:var(--color-text-1)]">相关会话</h3>
          <Select
            aria-label="加入哪个评测集"
            placeholder="选择要加入的评测集"
            value={datasetId}
            onChange={setDatasetId}
            style={{ width: 220 }}
            options={datasets.map((item) => ({ value: item.id, label: item.name }))}
          />
        </div>
        <ul>
          {issue.sessions.map((session) => {
            const agentName = findAgent(session.agentId)?.name ?? session.agentId;
            return (
              <li key={session.id} className="flex items-start gap-4 border-t border-[color:var(--yb-border-2)] py-3 first:border-t-0">
                <span className="min-w-0 flex-1 text-[14px] leading-[22px]">
                  <span className="block text-[color:var(--color-text-1)]">{session.input}</span>
                  <span className="block text-[color:var(--color-text-2)]">{session.symptom}</span>
                  <span className="block text-[12px] leading-[18px] text-[color:var(--color-text-3)]">
                    {agentName} · {session.time}
                  </span>
                </span>
                <span className="flex shrink-0 items-center gap-3">
                  <Link href={`/trace?q=${encodeURIComponent(agentName)}`} className={linkClass}>
                    链路追踪
                  </Link>
                  <Button
                    type="text"
                    size="small"
                    disabled={!datasetId || added(session.input)}
                    onClick={() => {
                      evaluationActions.addTraceToDataset(datasetId!, session.input);
                      globalMessage.ok("加入");
                    }}
                  >
                    {added(session.input) ? "已在评测集" : "加入评测集"}
                  </Button>
                </span>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}

export function SkillIssueDrawer({
  issue,
  state,
  onEditSkill,
  onClose,
}: {
  issue?: SkillIssue;
  state: IssueState;
  onEditSkill: () => void;
  onClose: () => void;
}) {
  const change = (next: IssueState, message: string) => {
    if (!issue) return;
    setIssueState(issue.id, next);
    globalMessage.ok(message);
    onClose();
  };

  return (
    <Drawer
      className={FORM_DRAWER_ARCO_CLASS}
      width={FORM_DRAWER_WIDTH_MD}
      title={issue?.title}
      visible={Boolean(issue)}
      onCancel={onClose}
      unmountOnExit
      footer={
        <div className="flex items-center gap-3">
          <Button type="primary" onClick={onEditSkill}>
            去修改技能
          </Button>
          {state === "open" ? (
            <>
              <Button type="secondary" onClick={() => change("resolved", "处理")}>
                标为已处理
              </Button>
              <Button type="secondary" onClick={() => change("ignored", "忽略")}>
                忽略
              </Button>
            </>
          ) : (
            <Button type="secondary" onClick={() => change("open", "重新打开")}>
              重新打开
            </Button>
          )}
        </div>
      }
    >
      {issue ? <IssueBody key={issue.id} issue={issue} state={state} /> : null}
    </Drawer>
  );
}
