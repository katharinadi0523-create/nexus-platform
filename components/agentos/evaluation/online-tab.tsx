"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Button,
  Link as ArcoLink,
  Modal,
  Switch,
  Tag,
  type TableColumnProps,
} from "@arco-design/web-react";
import { DataTable } from "@/components/agentos/shared/data-table";
import { SectionCard } from "@/components/agentos/shared/section-card";
import { TableEllipsisCell } from "@/components/aiux/components/TableEllipsisCell";
import { globalMessage } from "@/components/aiux/patterns/globalMessage";
import { findAgent } from "@/lib/mock/agentos/agents";
import {
  ONLINE_FILTER_CONFIG,
  type LowScoreSession,
  type OnlineFilterKey,
  type OnlineRule,
} from "@/lib/mock/agentos/evaluation";
import { AddToDatasetModal } from "./add-to-dataset-modal";
import { OnlineRuleDrawer } from "./online-rule-drawer";
import { evaluationActions, useEvaluationState } from "./store";

const FILTER_LABEL: Record<OnlineFilterKey, string> = Object.fromEntries(
  ONLINE_FILTER_CONFIG.map((item) => [item.value, item.label])
) as Record<OnlineFilterKey, string>;

export function OnlineTab() {
  const router = useRouter();
  const { onlineRules, lowScoreSessions, graders } = useEvaluationState();
  const [ruleDrawerVisible, setRuleDrawerVisible] = useState(false);
  const [editingRule, setEditingRule] = useState<OnlineRule | null>(null);
  const [addingSession, setAddingSession] = useState<LowScoreSession | null>(null);

  const gradersById = useMemo(
    () => Object.fromEntries(graders.map((item) => [item.id, item])),
    [graders]
  );

  const confirmDeleteRule = (rule: OnlineRule) => {
    Modal.confirm({
      title: `确定要删除抽检规则「${rule.name}」吗？`,
      content: "删除后将停止对该智能体的线上抽样评分。",
      okText: "确定",
      cancelText: "取消",
      onOk: () => {
        evaluationActions.deleteOnlineRule(rule.id);
        globalMessage.ok("删除");
      },
    });
  };

  const ruleColumns: TableColumnProps<OnlineRule>[] = [
    {
      title: "名称",
      dataIndex: "name",
      width: 196,
      render: (_: unknown, row: OnlineRule) => (
        <button
          type="button"
          onClick={() => {
            setEditingRule(row);
            setRuleDrawerVisible(true);
          }}
          className="min-w-0 max-w-full cursor-pointer truncate border-0 bg-transparent p-0 text-left text-[14px] font-semibold text-[color:var(--color-text-1)] hover:text-[color:rgb(var(--primary-6))]"
        >
          <TableEllipsisCell tooltip={row.name}>{row.name}</TableEllipsisCell>
        </button>
      ),
    },
    {
      title: "智能体",
      dataIndex: "agentId",
      width: 136,
      render: (agentId: string) => {
        const name = findAgent(agentId)?.name ?? agentId;
        return <TableEllipsisCell tooltip={name}>{name}</TableEllipsisCell>;
      },
    },
    {
      title: "过滤条件",
      dataIndex: "filterKey",
      width: 148,
      render: (key: OnlineFilterKey) => FILTER_LABEL[key],
    },
    {
      title: "抽样率",
      dataIndex: "sampleRate",
      width: 80,
      render: (rate: number) => <span className="tabular-nums">{rate}%</span>,
    },
    {
      title: "评分器",
      dataIndex: "graderIds",
      width: 196,
      render: (ids: string[]) => {
        const text = ids.map((id) => gradersById[id]?.name ?? id).join("、");
        return <TableEllipsisCell tooltip={text}>{text}</TableEllipsisCell>;
      },
    },
    {
      title: "启用",
      dataIndex: "enabled",
      width: 76,
      render: (enabled: boolean, row: OnlineRule) => (
        <Switch
          size="small"
          checked={enabled}
          aria-label={`${enabled ? "停用" : "启用"}${row.name}`}
          onChange={(checked) => {
            evaluationActions.toggleOnlineRule(row.id, checked);
            globalMessage.ok(checked ? "启用" : "停用");
          }}
        />
      ),
    },
    {
      title: "最近 7 天得分",
      dataIndex: "score7d",
      width: 120,
      render: (score: number) => (
        <span
          className={
            score < 80
              ? "font-semibold text-[color:rgb(var(--danger-6))] tabular-nums"
              : "font-semibold text-[color:var(--color-text-1)] tabular-nums"
          }
        >
          {score.toFixed(1)} 分
        </span>
      ),
    },
    {
      title: "操作",
      dataIndex: "actions",
      width: 108,
      fixed: "right",
      render: (_: unknown, row: OnlineRule) => (
        <span className="service-manage-actions inline-flex items-center gap-3">
          <ArcoLink
            onClick={() => {
              setEditingRule(row);
              setRuleDrawerVisible(true);
            }}
          >
            编辑
          </ArcoLink>
          <ArcoLink status="error" onClick={() => confirmDeleteRule(row)}>
            删除
          </ArcoLink>
        </span>
      ),
    },
  ];

  const lowScoreColumns: TableColumnProps<LowScoreSession>[] = [
    {
      title: "会话主题",
      dataIndex: "topic",
      width: 240,
      render: (_: unknown, row: LowScoreSession) => (
        <div className="flex min-w-0 items-center gap-2">
          <TableEllipsisCell tooltip={row.topic}>{row.topic}</TableEllipsisCell>
          {row.addedDatasetIds.length > 0 ? (
            <Tag size="small" color="green" bordered={false} className="shrink-0">
              已加入评测集
            </Tag>
          ) : null}
        </div>
      ),
    },
    {
      title: "智能体",
      dataIndex: "agentId",
      width: 160,
      render: (agentId: string) => findAgent(agentId)?.name ?? agentId,
    },
    {
      title: "得分",
      dataIndex: "score",
      width: 80,
      render: (score: number) => (
        <span className="font-semibold text-[color:rgb(var(--danger-6))] tabular-nums">
          {score} 分
        </span>
      ),
    },
    {
      title: "不合格的评分器",
      dataIndex: "failedGraderIds",
      width: 240,
      render: (ids: string[]) => (
        <span className="inline-flex flex-wrap gap-1">
          {ids.map((id) => {
            const grader = gradersById[id];
            return (
              <Tag
                key={id}
                size="small"
                bordered={false}
                color={grader?.dimension === "safety" ? "red" : "orangered"}
              >
                {grader?.name ?? id}
              </Tag>
            );
          })}
        </span>
      ),
    },
    {
      title: "时间",
      dataIndex: "time",
      width: 160,
      render: (time: string) => <span className="whitespace-nowrap tabular-nums">{time}</span>,
    },
    {
      title: "操作",
      dataIndex: "actions",
      width: 184,
      fixed: "right",
      render: (_: unknown, row: LowScoreSession) => (
        <span className="service-manage-actions inline-flex items-center gap-3">
          <ArcoLink
            onClick={() => {
              const name = findAgent(row.agentId)?.name;
              router.push(name ? `/trace?agent=${encodeURIComponent(name)}` : "/trace");
            }}
          >
            查看链路
          </ArcoLink>
          <ArcoLink onClick={() => setAddingSession(row)}>加入评测集</ArcoLink>
        </span>
      ),
    },
  ];

  return (
    <div className="flex flex-col gap-4">
      <SectionCard title="抽检规则">
        <DataTable<OnlineRule>
          rows={onlineRules}
          columns={ruleColumns}
          rowKey={(row) => row.id}
          searchPlaceholder="搜索抽检规则或智能体"
          searchText={(row) => `${row.name} ${findAgent(row.agentId)?.name ?? ""}`}
          actions={
            <Button
              type="primary"
              style={{ height: 32 }}
              onClick={() => {
                setEditingRule(null);
                setRuleDrawerVisible(true);
              }}
            >
              新建抽检规则
            </Button>
          }
          scrollX={1060}
        />
      </SectionCard>

      <SectionCard title="低分会话" description="抽检没达标的会话，可以加入评测集反复测。">
        <DataTable<LowScoreSession>
          rows={lowScoreSessions}
          columns={lowScoreColumns}
          rowKey={(row) => row.id}
          searchPlaceholder="搜索会话主题或智能体"
          searchText={(row) => `${row.topic} ${findAgent(row.agentId)?.name ?? ""}`}
          scrollX={1060}
        />
      </SectionCard>

      <OnlineRuleDrawer
        editingRule={editingRule}
        visible={ruleDrawerVisible}
        onClose={() => setRuleDrawerVisible(false)}
      />

      <AddToDatasetModal
        session={
          addingSession && {
            title: addingSession.topic,
            note: `${findAgent(addingSession.agentId)?.name ?? addingSession.agentId} · ${addingSession.score} 分 · ${addingSession.time}`,
          }
        }
        onClose={() => setAddingSession(null)}
        onConfirm={(datasetId) => {
          if (!addingSession) return;
          evaluationActions.addLowScoreToDataset(addingSession.id, datasetId);
          globalMessage.ok("加入");
        }}
      />
    </div>
  );
}
