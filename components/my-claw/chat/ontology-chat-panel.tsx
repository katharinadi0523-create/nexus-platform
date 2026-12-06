"use client";

import { useMemo, useState } from "react";
import { UserMessageEvent } from "@/components/claw-client/conversation-events";
import { ExecutionTurn } from "@/components/claw-client/execution-process/execution-turn";
import type { RawItem } from "@/components/claw-client/execution-process/model";
import { type ConversationPanelTask } from "@/components/claw-client/personal-conversation-side-panel";
import { PersonalConversationShell } from "@/components/claw-client/personal-conversation-shell";
import { getPersonalClawDetail } from "@/lib/mock/my-claw/personal-claw";
import type { MyClawSessionListItem } from "@/lib/mock/my-claw/types";
import { ComposerWithAgents } from "./composer-with-agents";

/**
 * 本体调用演示：主智能体依据场景描述召唤“本体助手”子智能体。
 * 主智能体与子智能体严格复用同一套会话事件组件库（ExecutionTurn / ConversationEventRenderer / UserMessageEvent）。
 */

const ONTOLOGY_AGENT_TASK_ID = "ontology-assistant";

const ONTOLOGY_AGENT: ConversationPanelTask = {
  id: ONTOLOGY_AGENT_TASK_ID,
  title: "本体助手",
  agentName: "本体助手",
  agentRole: "本体 · 客户与商机",
  kind: "subagent",
  status: "done",
  durationLabel: "21s",
  updatedAt: "2026-11-19T10:06:00.000Z",
  rounds: [
    {
      id: "round-1",
      label: "第 1 次调用",
      prompt: "查询华东区本季度（2026-10-01 起）仍在跟进的商机，按金额从高到低列出客户、商机、金额和负责人。",
      elapsed: 12,
      state: "done",
      items: [
        {
          kind: "thinking",
          id: "r1-t1",
          seconds: 5,
          text: "问题落在「商机」对象，区域和负责人要沿「商机 → 客户」「商机 → 负责人」两条链接取。",
        },
        {
          kind: "event",
          id: "r1-q1",
          tool: "OntologyObjectQuery",
          category: "ontology_query",
          name: "本体检索：对象「商机」（区域=华东，阶段=跟进中，命中 4 条）",
          runningName: "正在检索对象「商机」",
          ok: true,
          meta: { sceneName: "客户与商机" },
          detail: {
            type: "raw",
            input: "object: 商机 · 区域=华东 AND 阶段=跟进中 AND 创建时间 >= 2026-10-01",
            output: "命中 4 条：OPP-2611, OPP-2598, OPP-2574, OPP-2512",
          },
        },
        {
          kind: "event",
          id: "r1-q2",
          tool: "OntologyLinkQuery",
          category: "ontology_query",
          name: "本体检索：沿链接「商机 → 客户」「商机 → 负责人」补全字段",
          runningName: "正在查询关联客户与负责人",
          ok: true,
          meta: { sceneName: "客户与商机" },
          detail: {
            type: "raw",
            input: "links: [商机→客户, 商机→负责人]",
            output: "4 条商机已关联 4 个客户与 3 位负责人",
          },
        },
        {
          kind: "answer",
          id: "r1-ans",
          text: "已按金额降序整理 4 条华东区跟进中商机并交回主智能体：\n1. OPP-2611 华东智造 · 产线数字化二期（386 万，周宁）\n2. OPP-2598 申港物流 · 仓储调度平台（215 万，陆遥）\n3. OPP-2574 杭城医药 · 冷链追溯（128 万，周宁）\n4. OPP-2512 苏南新材 · 设备联网（64 万，何畅）",
        },
      ],
    },
    {
      id: "round-2",
      label: "第 2 次调用 · 延续同一会话",
      prompt: "上一轮第 1 条商机（OPP-2611 华东智造 · 产线数字化二期）关联了哪些报价单？对最新一张执行「提交报价审批」。",
      elapsed: 9,
      state: "done",
      items: [
        {
          kind: "thinking",
          id: "r2-t1",
          seconds: 5,
          text: "上一轮已拿到商机 ID（OPP-2611），直接沿「商机 → 报价单」遍历并提交最新报价单审批，无需重新检索商机。",
        },
        {
          kind: "event",
          id: "r2-q1",
          tool: "OntologyLinkQuery",
          category: "ontology_query",
          name: "本体检索：沿链接「商机 → 报价单」（3 张）",
          runningName: "正在查询关联报价单",
          ok: true,
          meta: { sceneName: "客户与商机" },
          detail: {
            type: "raw",
            input: "source: OPP-2611 · link: 商机→报价单",
            output: "Q-2026-1187 (11-17, 386万), Q-2026-1102 (11-03, 402万), Q-2026-0975 (10-21, 420万)",
          },
        },
        {
          kind: "event",
          id: "r2-a1",
          tool: "OntologyActionExecute",
          category: "ontology_action",
          name: "执行本体行为「提交报价审批」· Q-2026-1187",
          runningName: "正在执行「提交报价审批」",
          ok: true,
          meta: { targetName: "提交报价审批" },
          detail: {
            type: "raw",
            input: "action: 提交报价审批 · quote_id: Q-2026-1187",
            output: "status: 审批中 · flow_id: WF-20261119-08",
          },
        },
        {
          kind: "answer",
          id: "r2-ans",
          text: "Q-2026-1187（11-17，386 万）已成功提交审批，当前状态为「审批中」，已将 3 张报价单明细与审批状态交回主智能体。",
        },
      ],
    },
  ],
};

type Turn = { user: string; items: RawItem[]; elapsed: number };

const ONTOLOGY_TURNS: Turn[] = [
  {
    user: "华东区本季度还有哪些在跟进的商机？按金额排一下。",
    elapsed: 14,
    items: [
      { kind: "thinking", id: "o1-think", seconds: 6, text: "问题涉及客户和商机，在已绑定本体「客户与商机」的范围内，交给本体助手查询。" },
      {
        kind: "event",
        id: "o1-subagent",
        tool: "CallSubAgent",
        category: "subagent",
        name: "召唤子智能体「本体助手」",
        runningName: "正在召唤「本体助手」",
        ok: true,
        meta: { agentName: "本体助手" },
        detail: { type: "raw", input: "scene: 客户与商机 · query: 华东区跟进中商机", output: "已返回 4 条商机并按金额降序排列" },
      },
      {
        kind: "event",
        id: "o1-onto-query",
        tool: "OntologyObjectQuery",
        category: "ontology_query",
        name: "本体检索：对象「商机」→ 链接「客户」「负责人」（命中 4 条）",
        runningName: "正在检索本体「客户与商机」",
        ok: true,
        meta: { sceneName: "客户与商机" },
        detail: { type: "raw", input: "区域=华东 AND 阶段=跟进中", output: "命中 4 条商机，已按金额降序返回" },
      },
      {
        kind: "answer",
        id: "o1-answer",
        text: "华东区本季度在跟进的商机共 4 个，按金额排序：\n1. 华东智造 · 产线数字化二期 — 386 万，负责人 周宁\n2. 申港物流 · 仓储调度平台 — 215 万，负责人 陆遥\n3. 杭城医药 · 冷链追溯 — 128 万，负责人 周宁\n4. 苏南新材 · 设备联网 — 64 万，负责人 何畅",
      },
    ],
  },
  {
    user: "第一个商机关联了哪些报价单？最新那张帮我提交审批。",
    elapsed: 11,
    items: [
      { kind: "thinking", id: "o2-think", seconds: 5, text: "接着上一轮的商机问，继续交给本体助手；它还记得这条商机，不用重新检索。" },
      {
        kind: "event",
        id: "o2-subagent",
        tool: "CallSubAgent",
        category: "subagent",
        name: "延续子智能体「本体助手」（第 2 轮）",
        runningName: "正在与「本体助手」协作",
        ok: true,
        meta: { agentName: "本体助手" },
        detail: { type: "raw", input: "opp_id: OPP-2611 · action: 查询报价单并提交审批", output: "Q-2026-1187 已进入审批流程" },
      },
      {
        kind: "event",
        id: "o2-onto-query",
        tool: "OntologyLinkQuery",
        category: "ontology_query",
        name: "本体检索：沿链接「商机 → 报价单」查询（3 张）",
        runningName: "正在查询关联报价单",
        ok: true,
        meta: { sceneName: "客户与商机" },
      },
      {
        kind: "event",
        id: "o2-onto-action",
        tool: "OntologyActionExecute",
        category: "ontology_action",
        name: "执行本体行为「提交报价审批」· Q-2026-1187",
        runningName: "正在执行「提交报价审批」",
        ok: true,
        meta: { targetName: "提交报价审批" },
        detail: { type: "raw", input: "quote_id: Q-2026-1187", output: "status: 审批中" },
      },
      {
        kind: "answer",
        id: "o2-answer",
        text: "「华东智造 · 产线数字化二期」关联 3 张报价单：\n· Q-2026-1187（11-17）386 万\n· Q-2026-1102（11-03）402 万\n· Q-2026-0975（10-21）420 万\n最新的 Q-2026-1187 已提交审批，当前状态：审批中。",
      },
    ],
  },
];

function OntologyChatBody({ sessionId }: { sessionId: string }) {
  const detail = useMemo(() => getPersonalClawDetail(), []);
  const [draft, setDraft] = useState("");

  return (
    <div className="flex min-h-0 flex-1 flex-col bg-white">
      <div className="min-h-0 flex-1 overflow-y-auto px-5 py-6 lg:px-10">
        <div className="mx-auto w-full max-w-4xl space-y-6">
          {ONTOLOGY_TURNS.map((turn, index) => (
            <div key={index} className="space-y-4">
              <UserMessageEvent content={turn.user} />
              <ExecutionTurn items={turn.items} runningId={null} state="done" elapsed={turn.elapsed} />
            </div>
          ))}
        </div>
      </div>
      <div className="shrink-0 px-5 pb-4 pt-2 lg:px-10">
        <div className="mx-auto w-full max-w-4xl">
          <ComposerWithAgents
            detail={detail}
            modelScopeKey={sessionId}
            personalMode
            value={draft}
            onChange={setDraft}
            onSend={() => setDraft("")}
          />
        </div>
      </div>
    </div>
  );
}

export function OntologyChatPanel({ session }: { session: MyClawSessionListItem }) {
  const detail = useMemo(() => getPersonalClawDetail(), []);
  return (
    <PersonalConversationShell
      title={session.title}
      defaultOpen
      initialView="collaboration"
      outputs={[]}
      agents={[ONTOLOGY_AGENT]}
      leadAgentName={detail.overview.name}
      leadAgentStatus="等待下一轮任务"
    >
      <OntologyChatBody sessionId={session.id} />
    </PersonalConversationShell>
  );
}
