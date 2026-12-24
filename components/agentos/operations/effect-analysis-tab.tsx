"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Button, Table } from "@arco-design/web-react";
import { IconCheckCircleFill, IconLoading } from "@arco-design/web-react/icon";
import { AgentKindBadge, AgentSelect } from "@/components/agentos/shared/agent-fields";
import { SectionCard } from "@/components/agentos/shared/section-card";
import { TrendChart } from "@/components/agentos/shared/trend-chart";
import { PageLevelEmpty } from "@/components/aiux/components/PageLevelEmpty";
import { useAgents } from "@/lib/agentos/agent-store";
import {
  ANALYSIS_DAY_LABELS,
  analyzeAgent,
  EFFECT_LEVEL_ORDER,
  type EffectFinding,
} from "@/lib/agentos/effect-analysis";
import { useEffectMetrics, type EffectMetric } from "@/lib/agentos/effect-metrics";
import { formatCompact, formatPercent } from "@/lib/agentos/format";
import type { AgentRecord } from "@/lib/mock/agentos/agents";
import { BreakdownBars, EffectLevelDot, TEXT_LINK_CLASS } from "./parts";
import { useQueryState } from "./use-query-state";

const STEPS = ["读取近 28 天的指标", "和之前 21 天的水平比较", "找出从哪天开始变化", "核对改动记录和失败原因", "整理结论"];
const STEP_MS = 450;

const FINDING_FORMAT: Record<EffectFinding["unit"], (value: number) => string> = {
  percent: (value) => formatPercent(value),
  seconds: (value) => `${Math.round(value)} 秒`,
  tokens: (value) => formatCompact(Math.round(value)),
  count: (value) => Math.round(value).toLocaleString("zh-CN"),
};

function AnalysisSteps({ onDone }: { onDone: () => void }) {
  const [done, setDone] = useState(0);

  useEffect(() => {
    const timer = window.setTimeout(() => (done < STEPS.length ? setDone(done + 1) : onDone()), STEP_MS);
    return () => window.clearTimeout(timer);
  }, [done, onDone]);

  return (
    <SectionCard title="正在分析">
      <ol className="flex flex-col gap-2" aria-live="polite">
        {STEPS.slice(0, done + 1).map((step, index) => (
          <li key={step} className="flex items-center gap-2 text-[14px] leading-[22px] text-[color:var(--color-text-2)]">
            {index < done ? (
              <IconCheckCircleFill className="text-[color:rgb(var(--success-6))]" />
            ) : (
              <IconLoading className="text-[color:rgb(var(--primary-6))]" />
            )}
            {step}
          </li>
        ))}
      </ol>
    </SectionCard>
  );
}

function TextList({ items }: { items: string[] }) {
  return (
    <ul className="list-disc pl-5 text-[14px] leading-[22px] text-[color:var(--color-text-2)]">
      {items.map((item) => (
        <li key={item} className="mb-1 last:mb-0">
          {item}
        </li>
      ))}
    </ul>
  );
}

const blockTitleClass = "mb-2 text-[14px] leading-[22px] font-semibold text-[color:var(--color-text-1)]";

function AnalysisReport({ agent, metrics }: { agent: AgentRecord; metrics: EffectMetric[] }) {
  const analysis = useMemo(() => analyzeAgent(agent.id, metrics), [agent.id, metrics]);
  const [selectedKey, setSelectedKey] = useState<string>();

  const findings = [...analysis.findings].sort(
    (a, b) => EFFECT_LEVEL_ORDER[a.level] - EFFECT_LEVEL_ORDER[b.level]
  );
  const selected = findings.find((item) => item.key === selectedKey) ?? findings[0];

  const trend = useMemo(
    () =>
      selected
        ? {
            series: [
              { name: selected.name, color: "#184ff2", data: selected.series },
              { name: "之前 21 天的水平", color: "#ff7d00", dashed: true, data: selected.series.map(() => selected.baseline) },
            ],
            format: FINDING_FORMAT[selected.unit],
          }
        : undefined,
    [selected]
  );

  return (
    <>
      <SectionCard
        title={
          <span className="flex items-center gap-3">
            {agent.name}
            <AgentKindBadge agent={agent} />
            <EffectLevelDot level={analysis.level} />
          </span>
        }
        extra={
          <span className="flex items-center gap-4">
            <Link href={`/operations-overview?agent=${agent.id}`} className={TEXT_LINK_CLASS}>
              运营数据
            </Link>
            <Link href={`/trace?agent=${encodeURIComponent(agent.name)}`} className={TEXT_LINK_CLASS}>
              链路追踪
            </Link>
          </span>
        }
      >
        <p className="mb-4 text-[16px] leading-6 text-[color:var(--color-text-1)]">{analysis.summary}</p>
        <div className={analysis.causes.length > 0 ? "grid grid-cols-2 gap-8" : undefined}>
          {analysis.causes.length > 0 ? (
            <div className="min-w-0">
              <h3 className={blockTitleClass}>可能的原因</h3>
              <TextList items={analysis.causes} />
            </div>
          ) : null}
          <div className="min-w-0">
            <h3 className={blockTitleClass}>建议</h3>
            <TextList items={analysis.suggestions} />
          </div>
        </div>
      </SectionCard>

      {selected && trend ? (
        <SectionCard title="判断依据" description="近 7 天和之前 21 天比较。点一行看每天的变化。">
          <Table<EffectFinding>
            className="service-manage-table service-manage-list-table--row48-flex"
            border={false}
            pagination={false}
            rowKey="key"
            data={findings}
            onRow={(row) => ({ onClick: () => setSelectedKey(row.key), style: { cursor: "pointer" } })}
            columns={[
              {
                title: "指标",
                render: (_: unknown, row: EffectFinding) => (
                  <button
                    type="button"
                    aria-pressed={row.key === selected.key}
                    onClick={() => setSelectedKey(row.key)}
                    className={`cursor-pointer border-0 bg-transparent p-0 text-left ${
                      row.key === selected.key ? "font-semibold text-[color:rgb(var(--primary-6))]" : "text-[color:var(--color-text-1)]"
                    }`}
                  >
                    {row.name}
                  </button>
                ),
              },
              { title: "近 7 天", dataIndex: "recentText", width: 140 },
              { title: "之前 21 天", dataIndex: "baselineText", width: 140 },
              { title: "变化", dataIndex: "changeText", width: 160 },
              { title: "开始变化", width: 120, render: (_: unknown, row: EffectFinding) => row.startedOn ?? "—" },
              { title: "判断", width: 120, render: (_: unknown, row: EffectFinding) => <EffectLevelDot level={row.level} /> },
            ]}
          />
          <h3 className={`${blockTitleClass} mt-6`}>每日{selected.name.replace(/^日均/, "")}</h3>
          <TrendChart
            labels={ANALYSIS_DAY_LABELS}
            series={trend.series}
            formatValue={trend.format}
            fitRange={selected.unit !== "count"}
            ariaLabel={`近 28 天每日${selected.name}`}
            height={240}
          />
        </SectionCard>
      ) : null}

      {analysis.findings.length > 0 ? (
        <div className="grid shrink-0 grid-cols-2 gap-4">
          <SectionCard title="失败原因" className="min-w-0">
            <BreakdownBars
              items={analysis.failureReasons.map((item) => ({
                key: item.reason,
                label: item.reason,
                value: item.share,
                text: formatPercent(item.share, 0),
              }))}
            />
          </SectionCard>
          <SectionCard title="近 28 天的改动" className="min-w-0">
            {analysis.changes.length > 0 ? (
              <TextList items={analysis.changes.map((event) => `${event.time} ${event.text}（${event.by}）`)} />
            ) : (
              <p className="text-[14px] leading-[22px] text-[color:var(--color-text-3)]">没有改动记录</p>
            )}
          </SectionCard>
        </div>
      ) : null}
    </>
  );
}

export function EffectAnalysisTab() {
  const agents = useAgents();
  const metrics = useEffectMetrics();
  const { params, setQuery } = useQueryState();
  const agent = agents.find((item) => item.id === params.get("agent"));
  /** 已经出结论的智能体；换一个就重新分析 */
  const [finishedId, setFinishedId] = useState<string>();
  const [runCount, setRunCount] = useState(0);
  const finish = useMemo(() => () => setFinishedId(agent?.id), [agent?.id]);

  const suggested = useMemo(
    () =>
      agents
        .map((item) => ({ agent: item, analysis: analyzeAgent(item.id, metrics) }))
        .filter(({ analysis }) => analysis.level === "abnormal" || analysis.level === "attention")
        .sort((a, b) => EFFECT_LEVEL_ORDER[a.analysis.level] - EFFECT_LEVEL_ORDER[b.analysis.level]),
    [agents, metrics]
  );

  const finished = agent !== undefined && finishedId === agent.id;

  return (
    <>
      <div className="flex shrink-0 items-center gap-2">
        <AgentSelect
          agents={agents}
          value={agent?.id}
          allowClear
          placeholder="选择要分析的智能体"
          style={{ width: 320 }}
          onChange={(id) => setQuery({ agent: id })}
        />
        {agent ? (
          <Button
            type="primary"
            disabled={!finished}
            onClick={() => {
              setFinishedId(undefined);
              setRunCount((count) => count + 1);
            }}
          >
            重新分析
          </Button>
        ) : null}
      </div>

      {!agent ? (
        <SectionCard title="建议先看这几个" description="选一个智能体，效果分析助手会判断它是否异常，并给出依据和建议。">
          {suggested.length === 0 ? (
            <PageLevelEmpty layout="inline" description="目前没有效果变差的智能体" />
          ) : (
            <ul>
              {suggested.map(({ agent: item, analysis }) => (
                <li
                  key={item.id}
                  className="flex min-w-0 items-center gap-4 border-t border-[color:var(--color-border-1)] py-3 first:border-t-0 first:pt-0 last:pb-0"
                >
                  <span className="w-[80px] shrink-0">
                    <EffectLevelDot level={analysis.level} />
                  </span>
                  <span className="w-[160px] shrink-0 truncate text-[14px] leading-[22px] font-medium text-[color:var(--color-text-1)]">
                    {item.name}
                  </span>
                  <span className="min-w-0 flex-1 truncate text-[14px] leading-[22px] text-[color:var(--color-text-2)]" title={analysis.summary}>
                    {analysis.summary}
                  </span>
                  <Button type="text" size="small" onClick={() => setQuery({ agent: item.id })}>
                    开始分析
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </SectionCard>
      ) : finished ? (
        <AnalysisReport key={agent.id} agent={agent} metrics={metrics} />
      ) : (
        <AnalysisSteps key={`${agent.id}-${runCount}`} onDone={finish} />
      )}
    </>
  );
}
