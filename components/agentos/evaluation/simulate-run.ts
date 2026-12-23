import {
  isBlackBoxAgent,
  type CaseTrial,
  type EvalCase,
  type EvalDataset,
  type EvalGrader,
  type EvalRun,
  type ExecutionStep,
  type RunCaseResult,
} from "@/lib/mock/agentos/evaluation";

const passedVerdict = (grader: EvalGrader) => ({ graderId: grader.id, passed: true, reason: `符合「${grader.name}」的要求` });

/** 原型数据：同一条用例以前跑过就沿用当时的过程，没跑过的按期望步骤补一份。 */
function trialsOf(evalCase: EvalCase, index: number, run: EvalRun, graders: EvalGrader[], history?: RunCaseResult): CaseTrial[] {
  const blackBox = isBlackBoxAgent(run.agentId);
  const plan = evalCase.expectedSteps.length ? evalCase.expectedSteps : ["读取任务和文件", "执行任务", "检查结果"];
  return Array.from({ length: run.runsPerCase }, (_, attempt) => {
    const past = history?.trials[attempt % history.trials.length];
    const steps: ExecutionStep[] = past?.steps ?? plan.map((title, order) => ({
      id: `${evalCase.id}-${attempt}-${order}`,
      type: order === 0 ? "understand" : order === plan.length - 1 ? "output" : "skill",
      title,
      detail: title,
      durationMs: 1200 + order * 400,
      status: "ok",
    }));
    return {
      attempt: attempt + 1,
      durationMs: (past?.durationMs ?? 9000 + (index % 5) * 900) + attempt * 120,
      tokens: (past?.tokens ?? 8200 + (index % 4) * 760) + attempt * 60,
      steps: blackBox ? [] : steps,
      outputSummary: past?.outputSummary ?? `已完成“${evalCase.title}”，结果符合验收条件。`,
      graderVerdicts: graders.map((grader) => past?.graderVerdicts.find((item) => item.graderId === grader.id) ?? passedVerdict(grader)),
    };
  });
}

export function simulateCaseResults(run: EvalRun, dataset: EvalDataset | undefined, allGraders: EvalGrader[], runs: EvalRun[]): RunCaseResult[] {
  const graders = allGraders.filter((item) => run.graderIds.includes(item.id));
  const past = runs.filter((item) => item.id !== run.id && item.agentId === run.agentId && item.datasetId === run.datasetId).flatMap((item) => item.caseResults);
  return (dataset?.cases ?? []).map((evalCase, index) => {
    const history = past.find((item) => item.caseId === evalCase.id);
    return {
      caseId: evalCase.id,
      caseTitle: evalCase.title,
      caseInput: evalCase.input,
      trials: trialsOf(evalCase, index, run, graders, history),
      baselineTrials: run.compareVersion ? history?.baselineTrials ?? trialsOf(evalCase, index, run, graders) : undefined,
    };
  });
}
