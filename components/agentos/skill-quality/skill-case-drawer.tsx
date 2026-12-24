"use client";

import { useState } from "react";
import { Drawer, Radio } from "@arco-design/web-react";
import { IconFile } from "@arco-design/web-react/icon";
import { StepTimeline } from "@/components/agentos/evaluation/step-timeline";
import { ListTableStatusDot, STATUS_DOT_COLOR } from "@/components/aiux/components/ListTableStatusDot";
import { FORM_DRAWER_ARCO_CLASS, FORM_DRAWER_WIDTH_LG, FORM_DRAWER_WIDTH_MD } from "@/components/aiux/patterns/formPageLayout";
import type { CaseTrial, EvalGrader } from "@/lib/mock/agentos/evaluation";
import { SKILL_DIMENSIONS, type SkillCaseResult, type SkillEvalRun } from "@/lib/mock/agentos/skill-evaluation";

const titleClass = "mb-2 text-[14px] leading-[22px] font-semibold text-[color:var(--color-text-1)]";

function PassDot({ passed }: { passed: boolean }) {
  return <ListTableStatusDot color={passed ? STATUS_DOT_COLOR.success : STATUS_DOT_COLOR.failed} label={passed ? "通过" : "不通过"} />;
}

function OutputCheck({ side, trial, fileName }: { side: string; trial?: CaseTrial; fileName: string }) {
  const verdict = trial?.graderVerdicts.find((item) => item.graderId === "g-file-content");
  const missing = trial?.graderVerdicts.some((item) => item.graderId === "g-task-complete" && !item.passed);
  return (
    <div className="min-w-0 rounded-[8px] border border-[color:var(--yb-border-2)] p-4">
      <div className="flex items-center justify-between gap-3">
        <span className="text-[12px] leading-[18px] text-[color:var(--color-text-3)]">{side}</span>
        {verdict ? <PassDot passed={verdict.passed} /> : null}
      </div>
      <p className="mt-2 flex items-center gap-2 text-[14px] leading-[22px] text-[color:var(--color-text-1)]">
        <IconFile aria-hidden className="shrink-0 text-[color:var(--color-text-3)]" />
        <span className="min-w-0 break-all">{missing ? "没有生成文件" : fileName}</span>
      </p>
      <p className="mt-1 text-[14px] leading-[22px] text-[color:var(--color-text-2)]">{verdict?.reason ?? "这次评测没有选“产物正确”，没有核对文件内容。"}</p>
    </div>
  );
}

function CaseBody({ run, result, graders }: { run: SkillEvalRun; result: SkillCaseResult; graders: EvalGrader[] }) {
  const [attempt, setAttempt] = useState(1);
  const trial = result.trials.find((item) => item.attempt === attempt);
  const baseline = result.baselineTrials?.find((item) => item.attempt === attempt);
  const gradersById = Object.fromEntries(graders.map((item) => [item.id, item]));
  const compare = run.compareVersion;
  const grid = compare ? "grid grid-cols-2 gap-4" : "grid grid-cols-1 gap-4";

  return (
    <div className="flex flex-col gap-6">
      <section>
        <h3 className={titleClass}>任务</h3>
        <p className="text-[14px] leading-[22px] text-[color:var(--color-text-2)]">{result.caseInput}</p>
      </section>

      {result.trials.length > 1 ? (
        <Radio.Group type="button" className="yb-radio-button-group" value={attempt} onChange={setAttempt}>
          {result.trials.map((item) => (
            <Radio key={item.attempt} value={item.attempt}>
              第 {item.attempt} 次
            </Radio>
          ))}
        </Radio.Group>
      ) : null}

      <section>
        <h3 className={titleClass}>交付文件</h3>
        <div className={grid}>
          <OutputCheck side={run.version} trial={trial} fileName={result.outputFile} />
          {compare ? <OutputCheck side={compare} trial={baseline} fileName={result.outputFile} /> : null}
        </div>
      </section>

      <section>
        <h3 className={titleClass}>评分理由</h3>
        <ul className="rounded-[8px] border border-[color:var(--yb-border-2)]">
          {SKILL_DIMENSIONS.filter((item) => run.dimensionKeys.includes(item.key)).flatMap((dimension) =>
            dimension.graderIds.map((graderId) => {
              const verdict = trial?.graderVerdicts.find((item) => item.graderId === graderId);
              const before = baseline?.graderVerdicts.find((item) => item.graderId === graderId);
              if (!verdict) return null;
              return (
                <li key={graderId} className="flex items-start gap-4 border-t border-[color:var(--yb-border-2)] px-4 py-3 first:border-t-0">
                  <span className="w-[84px] shrink-0 text-[14px] leading-[22px] text-[color:var(--color-text-3)]">{dimension.label}</span>
                  <span className="min-w-0 flex-1 text-[14px] leading-[22px]">
                    <span className="block text-[color:var(--color-text-1)]">{gradersById[graderId]?.name ?? "评分器已删除"}</span>
                    <span className="block text-[color:var(--color-text-2)]">{verdict.reason}</span>
                  </span>
                  <span className="shrink-0 text-right">
                    <PassDot passed={verdict.passed} />
                    {compare && before && before.passed !== verdict.passed ? (
                      <span className="block text-[12px] leading-[18px] text-[color:var(--color-text-3)]">
                        {compare}：{before.passed ? "通过" : "不通过"}
                      </span>
                    ) : null}
                  </span>
                </li>
              );
            })
          )}
        </ul>
      </section>

      <section>
        <h3 className={titleClass}>执行过程</h3>
        <div className={grid}>
          <StepTimeline title={run.version} trial={trial} gradersById={gradersById} />
          {compare ? <StepTimeline title={compare} trial={baseline} gradersById={gradersById} /> : null}
        </div>
      </section>
    </div>
  );
}

export function SkillCaseDrawer({ run, result, graders, onClose }: { run: SkillEvalRun; result?: SkillCaseResult; graders: EvalGrader[]; onClose: () => void }) {
  return (
    <Drawer
      className={FORM_DRAWER_ARCO_CLASS}
      width={run.compareVersion ? FORM_DRAWER_WIDTH_LG : FORM_DRAWER_WIDTH_MD}
      title={result?.caseTitle}
      visible={Boolean(result)}
      onCancel={onClose}
      footer={null}
      unmountOnExit
    >
      {result ? <CaseBody key={result.caseId} run={run} result={result} graders={graders} /> : null}
    </Drawer>
  );
}
