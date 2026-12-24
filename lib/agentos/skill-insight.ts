"use client";

import { createBrowserStore } from "@/lib/agentos/browser-store";
import type { EffectLevel } from "@/lib/agentos/effect-analysis";
import { TOTAL_DAYS } from "@/lib/mock/agentos/operations";
import { SKILL_ISSUES, sumSkill, type SkillCounts } from "@/lib/mock/agentos/skill-usage";

export type IssueState = "open" | "resolved" | "ignored";

export const ISSUE_STATE_LABEL: Record<IssueState, string> = {
  open: "待处理",
  resolved: "已处理",
  ignored: "已忽略",
};

const store = createBrowserStore<Record<string, IssueState>>("agentos.skill-issues.v1", {});

export const useIssueStates = store.use;

export function setIssueState(id: string, state: IssueState) {
  store.set((current) => ({ ...current, [id]: state }));
}

export function skillIssues(skillId: string) {
  return SKILL_ISSUES.filter((issue) => issue.skillId === skillId);
}

export function countOpenIssues(skillId: string, states: Record<string, IssueState>) {
  return skillIssues(skillId).filter((issue) => (states[issue.id] ?? "open") === "open").length;
}

export const failRate = (counts: SkillCounts) => (counts.calls > 0 ? counts.failed / counts.calls : undefined);

const RECENT = { start: TOTAL_DAYS - 7, end: TOTAL_DAYS };
const BEFORE = { start: TOTAL_DAYS - 28, end: TOTAL_DAYS - 7 };

/** 失败率比之前 21 天高多少、或本身多高，算需关注和异常。 */
export const SKILL_THRESHOLDS = { attention: { rise: 0.03, rate: 0.05 }, abnormal: { rise: 0.08, rate: 0.15 } } as const;

export interface SkillHealth {
  level: EffectLevel;
  recentRate?: number;
  beforeRate?: number;
}

/** 近 7 天和之前 21 天比较，和智能体的判断用同样的时间段。 */
export function skillHealth(skillId: string): SkillHealth {
  const recentRate = failRate(sumSkill(skillId, RECENT));
  const beforeRate = failRate(sumSkill(skillId, BEFORE));
  if (recentRate === undefined) return { level: "nodata", beforeRate };
  const rise = recentRate - (beforeRate ?? recentRate);
  const reaches = (limit: { rise: number; rate: number }) => rise >= limit.rise || recentRate >= limit.rate;
  const level: EffectLevel = reaches(SKILL_THRESHOLDS.abnormal) ? "abnormal" : reaches(SKILL_THRESHOLDS.attention) ? "attention" : "normal";
  return { level, recentRate, beforeRate };
}

export type SkillDetailView = "files" | "evaluation" | "insight";

export function skillDetailHref(skillId: string, tab: SkillDetailView = "files") {
  return `/skills-management?skill=${encodeURIComponent(skillId)}${tab === "files" ? "" : `&view=${tab}`}`;
}
