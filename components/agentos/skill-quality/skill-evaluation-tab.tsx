"use client";

import { useState } from "react";
import { Button, Modal, Select, Spin } from "@arco-design/web-react";
import { useEvaluationState } from "@/components/agentos/evaluation/store";
import { SectionCard } from "@/components/agentos/shared/section-card";
import { PageLevelEmpty } from "@/components/aiux/components/PageLevelEmpty";
import { globalMessage } from "@/components/aiux/patterns/globalMessage";
import { createSkillRun, deleteSkillRun, useSkillEvaluations } from "@/lib/agentos/skill-evaluation-store";
import type { SkillEvalRun } from "@/lib/mock/agentos/skill-evaluation";
import { SkillRunFormDrawer } from "./skill-run-form-drawer";
import { SkillRunReport } from "./skill-run-report";

export interface SkillSubject {
  id: string;
  displayName: string;
  owner: string;
}

export function SkillEvaluationTab({ skill, versions }: { skill: SkillSubject; versions: string[] }) {
  const { runs } = useSkillEvaluations();
  const { datasets } = useEvaluationState();
  const [selectedId, setSelectedId] = useState<string>();
  const [formVisible, setFormVisible] = useState(false);

  const skillRuns = runs.filter((item) => item.skillId === skill.id);
  const run = skillRuns.find((item) => item.id === selectedId) ?? skillRuns[0];
  const runCases = run ? datasets.find((item) => item.id === run.datasetId)?.cases : undefined;

  const rerun = (source: SkillEvalRun) => {
    const { name, skillId, skillName, version, compareVersion, datasetId, dimensionKeys, model, runsPerCase, creator } = source;
    setSelectedId(createSkillRun({ name, skillId, skillName, version, compareVersion, datasetId, dimensionKeys, model, runsPerCase, creator }, runCases ?? []));
    globalMessage.ok("提交");
  };

  const confirmDelete = (target: SkillEvalRun) => {
    Modal.confirm({
      title: `确定要删除「${target.name}」吗？`,
      content: "删除后这次评测的得分和执行过程无法恢复。",
      okText: "确定",
      cancelText: "取消",
      onOk: () => {
        deleteSkillRun(target.id);
        setSelectedId(undefined);
        globalMessage.ok("删除");
      },
    });
  };

  const createButton = (
    <Button type="primary" onClick={() => setFormVisible(true)}>
      新建评测
    </Button>
  );

  return (
    <div className="flex min-h-full min-w-[900px] flex-col gap-4 p-6">
      {run ? (
        <>
          <div className="flex shrink-0 items-center justify-between gap-4">
            <Select aria-label="选择评测" value={run.id} onChange={setSelectedId} style={{ width: 400 }}>
              {skillRuns.map((item) => (
                <Select.Option key={item.id} value={item.id}>
                  {item.name}
                  <span className="ml-2 text-[12px] text-[color:var(--color-text-3)]">{item.status === "running" ? "运行中" : item.completedAt}</span>
                </Select.Option>
              ))}
            </Select>
            <div className="flex shrink-0 items-center gap-2">
              <Button type="secondary" disabled={run.status === "running"} onClick={() => confirmDelete(run)}>
                删除
              </Button>
              <Button type="secondary" disabled={run.status === "running" || !runCases?.length} onClick={() => rerun(run)}>
                再次运行
              </Button>
              {createButton}
            </div>
          </div>
          {run.status === "running" ? (
            <SectionCard>
              <div role="status" className="flex flex-col items-center gap-4 py-16 text-[14px] leading-[22px] text-[color:var(--color-text-2)]">
                <Spin />
                正在逐条运行用例，完成后显示得分
              </div>
            </SectionCard>
          ) : (
            <SkillRunReport key={run.id} run={run} />
          )}
        </>
      ) : (
        <PageLevelEmpty title="还没有评测过" description="用同一批任务比较有没有这个技能、新旧版本之间的差别" actions={createButton} />
      )}

      <SkillRunFormDrawer
        visible={formVisible}
        skill={skill}
        versions={versions}
        defaultDatasetId={run?.datasetId}
        onClose={() => setFormVisible(false)}
        onCreated={setSelectedId}
      />
    </div>
  );
}
