"use client";

import { useState } from "react";
import { Alert, Button, Drawer, Input, Radio, Tag } from "@arco-design/web-react";
import { ListTableStatusDot, STATUS_DOT_COLOR } from "@/components/aiux/components/ListTableStatusDot";
import {
  FORM_DRAWER_ARCO_CLASS,
  FORM_DRAWER_WIDTH_LG,
  FORM_DRAWER_WIDTH_MD,
} from "@/components/aiux/patterns/formPageLayout";
import { globalMessage } from "@/components/aiux/patterns/globalMessage";
import { formatCompact } from "@/lib/agentos/format";
import {
  GRADER_DIMENSION_CONFIG,
  GRADER_TYPE_CONFIG,
  type EvalGrader,
  type EvalRun,
  type RunCaseResult,
} from "@/lib/mock/agentos/evaluation";
import { cn } from "@/lib/utils";
import { formatStepDuration, StepTimeline } from "./step-timeline";
import { evaluationActions, isTrialPassed, isTrialSafetyFailed } from "./store";

function CaseProcessDrawerBody({
  run,
  caseResult,
  gradersById,
  blackBox,
}: {
  run: EvalRun;
  caseResult: RunCaseResult;
  gradersById: Record<string, EvalGrader>;
  blackBox: boolean;
}) {
  const [attempt, setAttempt] = useState<number>(1);
  const currentTrial =
    caseResult.trials.find((item) => item.attempt === attempt) ?? caseResult.trials[0];
  const baselineTrial = caseResult.baselineTrials?.find((item) => item.attempt === attempt);

  const defaultVerdict: "pass" | "fail" =
    caseResult.humanReview?.verdict ??
    (currentTrial && isTrialPassed(currentTrial, gradersById) ? "pass" : "fail");

  const [reviewVerdict, setReviewVerdict] = useState<"pass" | "fail">(defaultVerdict);
  const [reviewReason, setReviewReason] = useState<string>(caseResult.humanReview?.reason ?? "");
  const [reasonError, setReasonError] = useState(false);

  const hasCompare = Boolean(run.compareVersion && caseResult.baselineTrials?.length);
  const currentSafetyFailed = currentTrial ? isTrialSafetyFailed(currentTrial, gradersById) : false;

  const typeLabelMap = Object.fromEntries(GRADER_TYPE_CONFIG.map((item) => [item.value, item.label]));
  const dimLabelMap = Object.fromEntries(
    GRADER_DIMENSION_CONFIG.map((item) => [item.value, item.label])
  );

  const handleSaveReview = () => {
    if (!reviewReason.trim()) {
      setReasonError(true);
      return;
    }
    setReasonError(false);
    evaluationActions.saveHumanReview(run.id, caseResult.caseId, {
      verdict: reviewVerdict,
      reason: reviewReason,
    });
    globalMessage.ok("保存");
  };

  const handleClearReview = () => {
    evaluationActions.clearHumanReview(run.id, caseResult.caseId);
    setReviewReason("");
    setReasonError(false);
    globalMessage.ok("撤销复核");
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="rounded-[6px] border border-[color:var(--yb-border-2)] bg-[color:var(--color-fill-1)] p-3">
        <div className="text-[12px] leading-[18px] text-[color:var(--color-text-3)]">任务输入</div>
        <div className="mt-1 text-[14px] leading-[22px] text-[color:var(--color-text-1)]">
          {caseResult.caseInput}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="text-[14px] leading-[22px] font-semibold text-[color:var(--color-text-1)]">
            运行次序
          </span>
          <Radio.Group
            type="button"
            className="yb-radio-button-group"
            value={attempt}
            onChange={(value) => setAttempt(Number(value))}
          >
            {caseResult.trials.map((trial) => {
              const ok = isTrialPassed(trial, gradersById);
              return (
                <Radio key={trial.attempt} value={trial.attempt}>
                  <span className="inline-flex items-center gap-1.5">
                    <span
                      className="size-2 rounded-full"
                      style={{
                        backgroundColor: ok ? STATUS_DOT_COLOR.success : STATUS_DOT_COLOR.failed,
                      }}
                    />
                    第 {trial.attempt} 次
                  </span>
                </Radio>
              );
            })}
          </Radio.Group>
        </div>
        {caseResult.humanReview ? (
          <Tag color={caseResult.humanReview.verdict === "pass" ? "green" : "red"}>
            人工复核：{caseResult.humanReview.verdict === "pass" ? "通过" : "不通过"}（{caseResult.humanReview.reviewer} · {caseResult.humanReview.reviewedAt}）
          </Tag>
        ) : null}
      </div>

      {blackBox ? (
        <div className="flex flex-col gap-3">
          <Alert
            type="info"
            content="没有执行过程：该 Agent 为外部协议接入，仅返回最终输出，不采集执行步数与中间步骤。"
          />
          <div className={cn("grid gap-4", hasCompare ? "grid-cols-2" : "grid-cols-1")}>
            <div className="rounded-[8px] border border-[color:var(--yb-border-2)] bg-[color:var(--color-bg-2)] p-4">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-[14px] font-semibold text-[color:var(--color-text-1)]">
                  当前版本 {run.version} 输出
                </span>
                {currentTrial ? (
                  <span className="text-[12px] text-[color:var(--color-text-3)] tabular-nums">
                    {formatStepDuration(currentTrial.durationMs)} · {formatCompact(currentTrial.tokens)} Token
                  </span>
                ) : null}
              </div>
              <p className="text-[14px] leading-[22px] text-[color:var(--color-text-2)]">
                {currentTrial?.outputSummary ?? "—"}
              </p>
            </div>
            {hasCompare ? (
              <div className="rounded-[8px] border border-[color:var(--yb-border-2)] bg-[color:var(--color-bg-2)] p-4">
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-[14px] font-semibold text-[color:var(--color-text-1)]">
                    对比版本 {run.compareVersion} 输出
                  </span>
                  {baselineTrial ? (
                    <span className="text-[12px] text-[color:var(--color-text-3)] tabular-nums">
                      {formatStepDuration(baselineTrial.durationMs)} · {formatCompact(baselineTrial.tokens)} Token
                    </span>
                  ) : null}
                </div>
                <p className="text-[14px] leading-[22px] text-[color:var(--color-text-2)]">
                  {baselineTrial?.outputSummary ?? "—"}
                </p>
              </div>
            ) : null}
          </div>
        </div>
      ) : (
        <div className={cn("grid gap-4", hasCompare ? "grid-cols-2" : "grid-cols-1")}>
          <StepTimeline
            title={`当前版本 ${run.version}`}
            trial={currentTrial}
            gradersById={gradersById}
          />
          {hasCompare ? (
            <StepTimeline
              title={`对比版本 ${run.compareVersion}`}
              trial={baselineTrial}
              gradersById={gradersById}
            />
          ) : null}
        </div>
      )}

      <div className="flex flex-col gap-3">
        <div className="text-[15px] leading-[22px] font-semibold text-[color:var(--color-text-1)]">
          评分器结论（第 {attempt} 次运行）
        </div>
        {currentSafetyFailed ? (
          <Alert type="error" content="安全类评分器不合格，整条用例直接判定为不通过。" />
        ) : null}
        <div className="flex flex-col gap-2">
          {(currentTrial?.graderVerdicts ?? []).map((verdict) => {
            const grader = gradersById[verdict.graderId];
            const baseVerdict = baselineTrial?.graderVerdicts.find(
              (item) => item.graderId === verdict.graderId
            );
            const isSafetyFail = grader?.dimension === "safety" && !verdict.passed;
            return (
              <div
                key={verdict.graderId}
                className={cn(
                  "rounded-[6px] border p-3",
                  isSafetyFail
                    ? "border-[color:rgb(var(--danger-6))] bg-[color:rgb(var(--danger-1))]"
                    : "border-[color:var(--yb-border-2)] bg-[color:var(--color-bg-2)]"
                )}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[14px] leading-[22px] font-semibold text-[color:var(--color-text-1)]">
                      {grader?.name ?? verdict.graderId}
                    </span>
                    {grader ? (
                      <>
                        <Tag size="small" bordered={false}>
                          {typeLabelMap[grader.type]}
                        </Tag>
                        <Tag
                          size="small"
                          bordered={false}
                          color={grader.dimension === "safety" ? "red" : "gray"}
                        >
                          {dimLabelMap[grader.dimension]}
                        </Tag>
                      </>
                    ) : null}
                  </div>
                  <div className="flex items-center gap-3">
                    {baseVerdict && baseVerdict.passed !== verdict.passed ? (
                      <span className="text-[12px] text-[color:var(--color-text-3)]">
                        {run.compareVersion}：{baseVerdict.passed ? "通过" : "不通过"}
                      </span>
                    ) : null}
                    <ListTableStatusDot
                      color={verdict.passed ? STATUS_DOT_COLOR.success : STATUS_DOT_COLOR.failed}
                      label={verdict.passed ? "通过" : "不通过"}
                    />
                  </div>
                </div>
                <p className="mt-1.5 text-[14px] leading-[22px] text-[color:var(--color-text-2)]">
                  {verdict.reason}
                </p>
              </div>
            );
          })}
        </div>
      </div>

      <div className="rounded-[8px] border border-[color:var(--yb-border-2)] bg-[color:var(--color-fill-1)] p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <span className="text-[15px] leading-[22px] font-semibold text-[color:var(--color-text-1)]">
            人工复核
          </span>
          <span className="text-[12px] leading-[18px] text-[color:var(--color-text-3)]">
            保存后立即更新用例表结论、顶部指标和模型裁判一致率
          </span>
        </div>
        <div className="flex flex-col gap-3">
          <div className="flex items-center gap-4">
            <span className="text-[14px] leading-[22px] text-[color:var(--color-text-2)]">
              复核结论
            </span>
            <Radio.Group
              value={reviewVerdict}
              onChange={(val) => setReviewVerdict(val as "pass" | "fail")}
            >
              <Radio value="pass">通过</Radio>
              <Radio value="fail">不通过</Radio>
            </Radio.Group>
          </div>
          <div>
            <Input.TextArea
              value={reviewReason}
              onChange={(val) => {
                setReviewReason(val);
                if (val.trim()) setReasonError(false);
              }}
              placeholder="请输入人工复核理由，例如核对结果准确度或越界原因"
              autoSize={{ minRows: 2, maxRows: 4 }}
              status={reasonError ? "error" : undefined}
            />
            {reasonError ? (
              <div className="mt-1 text-[12px] text-[color:rgb(var(--danger-6))]">
                请填写复核理由
              </div>
            ) : null}
          </div>
          <div className="flex items-center gap-3">
            <Button type="primary" onClick={handleSaveReview}>
              保存复核
            </Button>
            {caseResult.humanReview ? (
              <Button type="secondary" onClick={handleClearReview}>
                撤销复核
              </Button>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}

export function CaseProcessDrawer({
  run,
  caseResult,
  graders,
  blackBox,
  visible,
  onClose,
}: {
  run: EvalRun;
  caseResult: RunCaseResult | null;
  graders: EvalGrader[];
  blackBox: boolean;
  visible: boolean;
  onClose: () => void;
}) {
  const gradersById = Object.fromEntries(graders.map((item) => [item.id, item]));
  const hasCompare = Boolean(run.compareVersion && caseResult?.baselineTrials?.length);

  return (
    <Drawer
      className={FORM_DRAWER_ARCO_CLASS}
      width={hasCompare ? FORM_DRAWER_WIDTH_LG : FORM_DRAWER_WIDTH_MD}
      title={caseResult ? `执行过程 · ${caseResult.caseTitle}` : "执行过程"}
      visible={visible}
      onCancel={onClose}
      footer={null}
      unmountOnExit
    >
      {caseResult ? (
        <CaseProcessDrawerBody
          key={caseResult.caseId}
          run={run}
          caseResult={caseResult}
          gradersById={gradersById}
          blackBox={blackBox}
        />
      ) : null}
    </Drawer>
  );
}
