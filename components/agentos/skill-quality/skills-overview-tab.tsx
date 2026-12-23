"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import type { TableColumnProps } from "@arco-design/web-react";
import { changeText, EffectLevelDot, formatCount, RangeSwitch, readRange, TEXT_LINK_CLASS } from "@/components/agentos/operations/parts";
import { useQueryState } from "@/components/agentos/operations/use-query-state";
import { DataTable } from "@/components/agentos/shared/data-table";
import { MetricRow, SectionCard } from "@/components/agentos/shared/section-card";
import { TableColumnFilterTitle } from "@/components/aiux/components/TableColumnFilterTitle";
import { LIST_TABLE_NAME_LINK_CLASSNAME } from "@/components/aiux/patterns/listTableNameLink";
import { EFFECT_LEVEL_LABEL, EFFECT_LEVEL_ORDER, type EffectLevel } from "@/lib/agentos/effect-analysis";
import { formatPercent } from "@/lib/agentos/format";
import { useGeneratedCapabilities } from "@/lib/agentos/generated-capabilities";
import { latestSkillRun, summarizeSkillRun, useSkillEvaluations } from "@/lib/agentos/skill-evaluation-store";
import { countOpenIssues, failRate, skillDetailHref, skillHealth, useIssueStates } from "@/lib/agentos/skill-insight";
import { rangeWindows } from "@/lib/mock/agentos/operations";
import { SKILL_CATALOG, skillAgentIds, sumSkill, UNTRACKED_AGENT_NAMES, type SkillCatalogItem, type SkillCounts } from "@/lib/mock/agentos/skill-usage";

interface SkillRow {
  skill: SkillCatalogItem;
  level: EffectLevel;
  counts: SkillCounts;
  previous: SkillCounts;
  agentCount: number;
  openIssues: number;
  evaluation?: { score: number; version: string };
}

const LEVEL_OPTIONS = (Object.keys(EFFECT_LEVEL_LABEL) as EffectLevel[]).map((value) => ({ value, label: EFFECT_LEVEL_LABEL[value] }));

export function SkillsOverviewTab() {
  const { params, setQuery } = useQueryState();
  const range = readRange(params.get("range"));
  const generated = useGeneratedCapabilities();
  const { runs } = useSkillEvaluations();
  const issueStates = useIssueStates();
  const [level, setLevel] = useState<string | null>(null);

  const rows = useMemo<SkillRow[]>(() => {
    const { current, previous } = rangeWindows(range);
    const skills: SkillCatalogItem[] = [
      ...SKILL_CATALOG,
      ...generated.skills.map((item) => ({ id: item.id, name: item.name, displayName: item.displayName, owner: "" })),
    ];
    return skills
      .map((skill) => {
        const run = latestSkillRun(runs, skill.id);
        return {
          skill,
          level: skillHealth(skill.id).level,
          counts: sumSkill(skill.id, current),
          previous: sumSkill(skill.id, previous),
          agentCount: skillAgentIds(skill.id).length,
          openIssues: countOpenIssues(skill.id, issueStates),
          evaluation: run ? { score: summarizeSkillRun(run).current.score, version: run.version } : undefined,
        };
      })
      .sort((a, b) => EFFECT_LEVEL_ORDER[a.level] - EFFECT_LEVEL_ORDER[b.level] || b.counts.calls - a.counts.calls);
  }, [generated.skills, issueStates, range, runs]);

  const total = rows.reduce((sum, row) => ({ calls: sum.calls + row.counts.calls, failed: sum.failed + row.counts.failed }), { calls: 0, failed: 0 });
  const before = rows.reduce((sum, row) => ({ calls: sum.calls + row.previous.calls, failed: sum.failed + row.previous.failed }), { calls: 0, failed: 0 });
  const used = rows.filter((row) => row.counts.calls > 0).length;

  const columns: TableColumnProps<SkillRow>[] = [
    {
      title: "技能",
      width: 190,
      render: (_: unknown, row: SkillRow) => (
        <Link href={skillDetailHref(row.skill.id, "insight")} className={LIST_TABLE_NAME_LINK_CLASSNAME}>
          {row.skill.displayName}
        </Link>
      ),
    },
    {
      title: <TableColumnFilterTitle title="判断" options={LEVEL_OPTIONS} value={level} onChange={setLevel} />,
      width: 110,
      render: (_: unknown, row: SkillRow) => <EffectLevelDot level={row.level} />,
    },
    { title: "线上版本", width: 90, render: (_: unknown, row: SkillRow) => row.skill.onlineVersion ?? "未发布" },
    { title: "调用次数", width: 100, render: (_: unknown, row: SkillRow) => formatCount(row.counts.calls) },
    { title: "使用的智能体", width: 120, render: (_: unknown, row: SkillRow) => `${row.agentCount} 个` },
    { title: "失败率", width: 90, render: (_: unknown, row: SkillRow) => (row.counts.calls > 0 ? formatPercent(failRate(row.counts) ?? 0) : "—") },
    { title: "平均耗时", width: 100, render: (_: unknown, row: SkillRow) => (row.counts.calls > 0 ? `${(row.counts.seconds / row.counts.calls).toFixed(1)} 秒` : "—") },
    {
      title: "最近评测得分",
      width: 140,
      render: (_: unknown, row: SkillRow) =>
        row.evaluation ? (
          <Link href={skillDetailHref(row.skill.id, "evaluation")} className={TEXT_LINK_CLASS}>
            {row.evaluation.score.toFixed(1)}（{row.evaluation.version}）
          </Link>
        ) : (
          "未评测"
        ),
    },
    { title: "待处理问题", width: 110, render: (_: unknown, row: SkillRow) => (row.openIssues > 0 ? `${row.openIssues} 个` : "—") },
    {
      title: "操作",
      width: 90,
      fixed: "right",
      render: (_: unknown, row: SkillRow) => (
        <Link href={skillDetailHref(row.skill.id, "insight")} className={TEXT_LINK_CLASS}>
          查看洞察
        </Link>
      ),
    },
  ];

  return (
    <>
      <div className="flex shrink-0 items-center gap-4">
        <RangeSwitch value={range} onChange={(next) => setQuery({ range: next })} />
        <span className="text-[14px] leading-[22px] text-[color:var(--color-text-3)]">{UNTRACKED_AGENT_NAMES.join("、")} 不回传执行步骤，它们的调用不在统计里。</span>
      </div>

      <SectionCard title="技能使用情况">
        <MetricRow
          metrics={[
            { label: "调用次数", value: formatCount(total.calls), note: changeText(total.calls, before.calls) },
            { label: "被用到的技能", value: `${used} / ${rows.length}`, note: `${rows.length - used} 个没有调用` },
            {
              label: "失败率",
              value: total.calls > 0 ? formatPercent(total.failed / total.calls) : "—",
              note: before.calls > 0 ? `上一周期 ${formatPercent(before.failed / before.calls)}` : undefined,
            },
            { label: "待处理问题", value: rows.reduce((sum, row) => sum + row.openIssues, 0), note: `涉及 ${rows.filter((row) => row.openIssues > 0).length} 个技能` },
          ]}
        />
      </SectionCard>

      <SectionCard title="各技能对比" description="判断依据是近 7 天和之前 21 天的失败率。会话成功不等于技能有效，效果以对照评测为准。">
        <DataTable<SkillRow>
          rows={level ? rows.filter((row) => row.level === level) : rows}
          columns={columns}
          rowKey={(row) => row.skill.id}
          searchPlaceholder="搜索技能名称"
          searchText={(row) => `${row.skill.displayName} ${row.skill.name}`}
          scrollX={1140}
        />
      </SectionCard>
    </>
  );
}
