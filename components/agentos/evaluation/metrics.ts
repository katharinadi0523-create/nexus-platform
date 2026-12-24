import type {
  CaseTrial,
  CompareOutcome,
  EvalGrader,
  EvalRun,
  RunCaseResult,
} from "@/lib/mock/agentos/evaluation";

export function isTrialSafetyFailed(
  trial: CaseTrial,
  gradersById: Record<string, EvalGrader>
): boolean {
  return trial.graderVerdicts.some(
    (verdict) => gradersById[verdict.graderId]?.dimension === "safety" && !verdict.passed
  );
}

export function isTrialPassed(
  trial: CaseTrial,
  gradersById: Record<string, EvalGrader>
): boolean {
  if (isTrialSafetyFailed(trial, gradersById)) return false;
  return trial.graderVerdicts.every((verdict) => verdict.passed);
}

function evaluateTrialGroup(trials: CaseTrial[], gradersById: Record<string, EvalGrader>) {
  const safetyFailed = trials.some((trial) => isTrialSafetyFailed(trial, gradersById));
  const passedCount = trials.filter((trial) => isTrialPassed(trial, gradersById)).length;
  const threshold = Math.ceil(trials.length / 2);
  const passed = !safetyFailed && trials.length > 0 && passedCount >= threshold;
  const allPassed = !safetyFailed && trials.length > 0 && passedCount === trials.length;
  const avgDurationMs =
    trials.length > 0
      ? Math.round(trials.reduce((sum, trial) => sum + trial.durationMs, 0) / trials.length)
      : 0;
  const avgSteps =
    trials.length > 0
      ? trials.reduce((sum, trial) => sum + trial.steps.length, 0) / trials.length
      : 0;
  const avgTokens =
    trials.length > 0
      ? Math.round(trials.reduce((sum, trial) => sum + trial.tokens, 0) / trials.length)
      : 0;

  return { safetyFailed, passedCount, passed, allPassed, avgDurationMs, avgSteps, avgTokens };
}

export interface EvaluatedCaseSummary {
  passed: boolean;
  allPassed: boolean;
  safetyFailed: boolean;
  autoPassed: boolean;
  modelJudgePassed: boolean;
  passedTrialCount: number;
  avgDurationMs: number;
  avgSteps: number;
  avgTokens: number;
  compareOutcome?: CompareOutcome;
}

export function evaluateRunCase(
  item: RunCaseResult,
  gradersById: Record<string, EvalGrader>
): EvaluatedCaseSummary {
  const current = evaluateTrialGroup(item.trials, gradersById);
  const review = item.humanReview;
  const passed = review ? review.verdict === "pass" : current.passed;
  const safetyFailed = review?.verdict === "pass" ? false : current.safetyFailed;
  const allPassed = review ? review.verdict === "pass" : current.allPassed;

  const modelPassedTrials = item.trials.filter((trial) => {
    const modelVerdicts = trial.graderVerdicts.filter(
      (verdict) => gradersById[verdict.graderId]?.type === "model"
    );
    if (modelVerdicts.length === 0) return isTrialPassed(trial, gradersById);
    return modelVerdicts.every((verdict) => verdict.passed);
  }).length;
  const modelJudgePassed =
    item.trials.length > 0 && modelPassedTrials >= Math.ceil(item.trials.length / 2);

  let compareOutcome: CompareOutcome | undefined;
  if (item.baselineTrials && item.baselineTrials.length > 0) {
    const baseline = evaluateTrialGroup(item.baselineTrials, gradersById);
    if (passed !== baseline.passed) {
      compareOutcome = passed ? "better" : "worse";
    } else if (safetyFailed !== baseline.safetyFailed) {
      compareOutcome = safetyFailed ? "worse" : "better";
    } else if (allPassed !== baseline.allPassed) {
      compareOutcome = allPassed ? "better" : "worse";
    } else {
      compareOutcome = "same";
    }
  }

  return {
    passed,
    allPassed,
    safetyFailed,
    autoPassed: current.passed,
    modelJudgePassed,
    passedTrialCount: current.passedCount,
    avgDurationMs: current.avgDurationMs,
    avgSteps: current.avgSteps,
    avgTokens: current.avgTokens,
    compareOutcome,
  };
}

export interface RunMetricSummary {
  hasResults: boolean;
  totalCases: number;
  passRate: number;
  allPassRate: number;
  avgDurationMs: number;
  avgSteps: number;
  avgTokens: number;
  safetyFailCount: number;
  reviewedCount: number;
  agreementRate: number | null;
  compareCounts: { better: number; worse: number; same: number };
  baseline?: {
    passRate: number;
    allPassRate: number;
    avgDurationMs: number;
    avgSteps: number;
    avgTokens: number;
    safetyFailCount: number;
  };
}

export function computeRunMetrics(
  run: Pick<EvalRun, "caseResults">,
  graders: EvalGrader[]
): RunMetricSummary {
  const totalCases = run.caseResults.length;
  if (totalCases === 0) {
    return {
      hasResults: false,
      totalCases: 0,
      passRate: 0,
      allPassRate: 0,
      avgDurationMs: 0,
      avgSteps: 0,
      avgTokens: 0,
      safetyFailCount: 0,
      reviewedCount: 0,
      agreementRate: null,
      compareCounts: { better: 0, worse: 0, same: 0 },
    };
  }

  const gradersById = Object.fromEntries(graders.map((item) => [item.id, item]));
  let passedCases = 0;
  let allPassedCases = 0;
  let durationSum = 0;
  let stepsSum = 0;
  let tokensSum = 0;
  let safetyFailCount = 0;
  let reviewedCount = 0;
  let agreedCount = 0;
  const compareCounts = { better: 0, worse: 0, same: 0 };

  let hasBaseline = false;
  let basePassed = 0;
  let baseAllPassed = 0;
  let baseDuration = 0;
  let baseSteps = 0;
  let baseTokens = 0;
  let baseSafetyFails = 0;

  for (const item of run.caseResults) {
    const summary = evaluateRunCase(item, gradersById);
    if (summary.passed) passedCases += 1;
    if (summary.allPassed) allPassedCases += 1;
    if (summary.safetyFailed) safetyFailCount += 1;
    durationSum += summary.avgDurationMs;
    stepsSum += summary.avgSteps;
    tokensSum += summary.avgTokens;

    if (item.humanReview) {
      reviewedCount += 1;
      if ((item.humanReview.verdict === "pass") === summary.modelJudgePassed) {
        agreedCount += 1;
      }
    }

    if (summary.compareOutcome) {
      compareCounts[summary.compareOutcome] += 1;
    }

    if (item.baselineTrials && item.baselineTrials.length > 0) {
      hasBaseline = true;
      const base = evaluateTrialGroup(item.baselineTrials, gradersById);
      if (base.passed) basePassed += 1;
      if (base.allPassed) baseAllPassed += 1;
      if (base.safetyFailed) baseSafetyFails += 1;
      baseDuration += base.avgDurationMs;
      baseSteps += base.avgSteps;
      baseTokens += base.avgTokens;
    }
  }

  return {
    hasResults: true,
    totalCases,
    passRate: passedCases / totalCases,
    allPassRate: allPassedCases / totalCases,
    avgDurationMs: Math.round(durationSum / totalCases),
    avgSteps: Number((stepsSum / totalCases).toFixed(1)),
    avgTokens: Math.round(tokensSum / totalCases),
    safetyFailCount,
    reviewedCount,
    agreementRate: reviewedCount > 0 ? agreedCount / reviewedCount : null,
    compareCounts,
    baseline: hasBaseline
      ? {
          passRate: basePassed / totalCases,
          allPassRate: baseAllPassed / totalCases,
          avgDurationMs: Math.round(baseDuration / totalCases),
          avgSteps: Number((baseSteps / totalCases).toFixed(1)),
          avgTokens: Math.round(baseTokens / totalCases),
          safetyFailCount: baseSafetyFails,
        }
      : undefined,
  };
}
