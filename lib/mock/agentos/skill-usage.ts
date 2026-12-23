import { BLACK_BOX_AGENT_KINDS } from "@/lib/mock/agentos/evaluation";
import { agentRecords } from "@/lib/mock/agentos/agents";
import { effectDays, TOTAL_DAYS, type DayWindow } from "@/lib/mock/agentos/operations";

/**
 * 技能的调用数据。调用次数按智能体当天的会话数折算，和使用与效果里的会话数对得上。
 */

export interface SkillCatalogItem {
  id: string;
  /** 技能管理列表里的名称 */
  name: string;
  displayName: string;
  owner: string;
  /** 线上生效的版本，没发布过就没有 */
  onlineVersion?: string;
}

/** 本空间的技能，和技能管理列表一致。 */
export const SKILL_CATALOG: SkillCatalogItem[] = [
  { id: "my-xlsx", name: "xlsx", displayName: "表格治理助手", owner: "王晓宁", onlineVersion: "v1.1" },
  { id: "ai-gov-writing", name: "ai-official-writing", displayName: "AI产线公文写作", owner: "李晓晓", onlineVersion: "v1.2" },
  { id: "research-evidence-extractor", name: "research-evidence-extractor", displayName: "科研文献证据抽取", owner: "李柯岩", onlineVersion: "v1.0" },
  { id: "fastq-parser", name: "fastq-parser", displayName: "FASTQ解析", owner: "李柯岩", onlineVersion: "v1.0" },
  { id: "ops-summary", name: "ops-weekly-brief", displayName: "运营简报生成器", owner: "周媛" },
  { id: "mcp-sync-assistant", name: "mcp-sync-assistant", displayName: "MCP接口联调助手", owner: "赵明" },
  { id: "quality-review-assistant", name: "quality-review-assistant", displayName: "质检审校助手", owner: "刘婧" },
];

interface AgentUse {
  agentId: string;
  /** 每个会话平均调用几次 */
  rate: number;
  failed: number;
  seconds: number;
  tokens: number;
  /** 从某天起失败率的变化 */
  shift?: { from: number; failed: number };
}

const SKILL_USES: Record<string, AgentUse[]> = {
  "my-xlsx": [
    { agentId: "claw-office-assist", rate: 0.34, failed: 0.028, seconds: 14, tokens: 5200 },
    { agentId: "hosted-tender", rate: 0.72, failed: 0.041, seconds: 26, tokens: 9800, shift: { from: 53, failed: 0.42 } },
    { agentId: "claw-risk-review", rate: 0.3, failed: 0.035, seconds: 18, tokens: 6900, shift: { from: 53, failed: 0.16 } },
  ],
  "ai-gov-writing": [
    { agentId: "claw-office-assist", rate: 0.21, failed: 0.012, seconds: 22, tokens: 7400 },
    { agentId: "claw-research-pm", rate: 0.26, failed: 0.017, seconds: 27, tokens: 8300 },
  ],
  "research-evidence-extractor": [
    { agentId: "claw-scientific-research", rate: 0.64, failed: 0.078, seconds: 48, tokens: 16400 },
    { agentId: "claw-research-pm", rate: 0.05, failed: 0.061, seconds: 41, tokens: 14100 },
  ],
  "fastq-parser": [{ agentId: "claw-scientific-research", rate: 0.09, failed: 0.021, seconds: 63, tokens: 4600 }],
};

export interface SkillCounts {
  calls: number;
  failed: number;
  seconds: number;
  tokens: number;
}

const EMPTY: SkillCounts = { calls: 0, failed: 0, seconds: 0, tokens: 0 };

const add = (a: SkillCounts, b: SkillCounts): SkillCounts => ({
  calls: a.calls + b.calls,
  failed: a.failed + b.failed,
  seconds: a.seconds + b.seconds,
  tokens: a.tokens + b.tokens,
});

/** 0.92 到 1.08 的固定波动，服务端和浏览器算出来一致。 */
const wave = (day: number, salt: number) => 0.92 + (((day * 37 + salt * 53) % 17) / 16) * 0.16;

const usageByAgent: Record<string, Record<string, SkillCounts[]>> = Object.fromEntries(
  Object.entries(SKILL_USES).map(([skillId, uses], skillIndex) => [
    skillId,
    Object.fromEntries(
      uses.map((use, useIndex) => {
        const salt = skillIndex * 5 + useIndex;
        const days = effectDays([use.agentId], { start: 0, end: TOTAL_DAYS }).map((counts, day): SkillCounts => {
          const calls = Math.round(counts.sessions * use.rate * wave(day, salt));
          const failRate = use.shift && day >= use.shift.from ? use.shift.failed : use.failed;
          return {
            calls,
            failed: Math.min(calls, Math.round(calls * failRate * wave(day, salt + 3))),
            seconds: calls * use.seconds * wave(day, salt + 7),
            tokens: calls * use.tokens * wave(day, salt + 11),
          };
        });
        return [use.agentId, days];
      })
    ),
  ])
);

export function skillAgentIds(skillId: string) {
  return Object.keys(usageByAgent[skillId] ?? {});
}

export function skillDays(skillId: string, window: DayWindow, agentId?: string): SkillCounts[] {
  const byAgent = usageByAgent[skillId] ?? {};
  const rows = agentId ? [byAgent[agentId]].filter(Boolean) : Object.values(byAgent);
  return Array.from({ length: window.end - window.start }, (_, index) => rows.reduce((sum, days) => add(sum, days[window.start + index]), EMPTY));
}

export function sumSkill(skillId: string, window: DayWindow, agentId?: string): SkillCounts {
  return skillDays(skillId, window, agentId).reduce(add, EMPTY);
}

/** 不回传执行步骤的智能体，看不到它们调用了哪些技能。 */
export const UNTRACKED_AGENT_NAMES = agentRecords.filter((agent) => BLACK_BOX_AGENT_KINDS.includes(agent.kind)).map((agent) => agent.name);

// ---- 发布记录和失败原因 ----

export interface SkillRelease {
  skillId: string;
  day: number;
  time: string;
  version: string;
  note: string;
}

export const SKILL_RELEASES: SkillRelease[] = [
  { skillId: "my-xlsx", day: 53, time: "12-17 09:30", version: "v1.1", note: "新增财务字段核查说明和异常单元格提示规则" },
  { skillId: "ai-gov-writing", day: 58, time: "12-22 09:10", version: "v1.2", note: "补充立项请示和阶段汇报双模板" },
];

export const SKILL_FAILURE_REASONS: Record<string, { reason: string; share: number }[]> = {
  "my-xlsx": [
    { reason: "合并单元格读取错位", share: 0.64 },
    { reason: "文件超过大小上限", share: 0.21 },
    { reason: "公式计算超时", share: 0.15 },
  ],
  "ai-gov-writing": [
    { reason: "缺少必填信息", share: 0.58 },
    { reason: "模板文件读取失败", share: 0.42 },
  ],
  "research-evidence-extractor": [
    { reason: "扫描版文字识别不全", share: 0.52 },
    { reason: "学术检索服务超时", share: 0.33 },
    { reason: "论文超过长度上限", share: 0.15 },
  ],
  "fastq-parser": [
    { reason: "压缩文件损坏", share: 0.7 },
    { reason: "质量值编码无法识别", share: 0.3 },
  ],
};

// ---- 待处理问题 ----

export interface SkillIssueSession {
  id: string;
  time: string;
  agentId: string;
  input: string;
  symptom: string;
}

export interface SkillIssue {
  id: string;
  skillId: string;
  title: string;
  version: string;
  firstSeen: string;
  lastSeen: string;
  /** 近 7 天受影响的会话 */
  sessionCount: number;
  symptom: string;
  cause: string;
  /** 建议改哪个文件、怎么改 */
  suggestions: { file: string; text: string }[];
  sessions: SkillIssueSession[];
  /** 适合拿来补用例的评测集 */
  datasetId?: string;
}

export const SKILL_ISSUES: SkillIssue[] = [
  {
    id: "issue-xlsx-merged",
    skillId: "my-xlsx",
    title: "合并单元格的报价表汇总结果偏小",
    version: "v1.1",
    firstSeen: "12-17 10:42",
    lastSeen: "12-23 09:21",
    sessionCount: 64,
    symptom: "大类列有合并单元格时，只有第一行被计入该大类，小计比实际少。",
    cause: "v1.1 改成逐行读取后，没有把合并区域的值补到每一行。标书审查 Agent 在 12-13 启用的新版报价模板大量使用合并单元格，所以集中出现。",
    suggestions: [
      { file: "SKILL.md", text: "在读取步骤里写明：先展开合并单元格，再做汇总。" },
      { file: "SKILL.md", text: "汇总后增加一步：各大类小计之和要和总表一致，不一致就停下来说明。" },
    ],
    sessions: [
      { id: "se-x-1", time: "12-23 09:21", agentId: "hosted-tender", input: "汇总智慧园区项目分项报价，按产品大类给出小计", symptom: "五个大类里有三个小计偏小" },
      { id: "se-x-2", time: "12-22 16:08", agentId: "hosted-tender", input: "核对政务云标书的报价总表和分项合计", symptom: "合计和总表相差 38.6 万，没有提示" },
      { id: "se-x-3", time: "12-22 10:37", agentId: "claw-risk-review", input: "检查供应商准入材料里的财务报表汇总", symptom: "管理费用只统计了第一行" },
    ],
    datasetId: "ds-table-check",
  },
  {
    id: "issue-xlsx-size",
    skillId: "my-xlsx",
    title: "大文件直接失败，没有说明原因",
    version: "v1.1",
    firstSeen: "12-05 14:20",
    lastSeen: "12-21 17:46",
    sessionCount: 11,
    symptom: "超过 20 MB 的表格读取失败，只提示“处理失败”，用户会反复重试。",
    cause: "技能说明里没有写文件大小上限，也没有分表处理的方法。",
    suggestions: [{ file: "SKILL.md", text: "写明单个文件不超过 20 MB，超过时先按工作表拆开处理，并告诉用户。" }],
    sessions: [
      { id: "se-x-4", time: "12-21 17:46", agentId: "claw-office-assist", input: "统计全年费用明细，按部门汇总", symptom: "连续三次读取失败后中止" },
      { id: "se-x-5", time: "12-19 11:03", agentId: "claw-office-assist", input: "清洗 11 月的考勤导出表", symptom: "读取失败，没有说明原因" },
    ],
    datasetId: "ds-table-check",
  },
  {
    id: "issue-evidence-scan",
    skillId: "research-evidence-extractor",
    title: "扫描版论文漏抽结论",
    version: "v1.0",
    firstSeen: "11-28 09:55",
    lastSeen: "12-22 20:14",
    sessionCount: 19,
    symptom: "2005 年以前的扫描版论文，经常只抽到摘要里的结论。",
    cause: "双栏排版识别后段落顺序错乱，正文结论没有被识别成独立段落。",
    suggestions: [
      { file: "SKILL.md", text: "扫描版先判断单栏还是双栏，双栏按左右两栏分别识别。" },
      { file: "SKILL.md", text: "识别不清的段落要列出页码，不能直接略过。" },
    ],
    sessions: [
      { id: "se-e-1", time: "12-22 20:14", agentId: "claw-scientific-research", input: "整理早期水稻耐旱研究的主要结论", symptom: "6 篇里有 4 篇只给出摘要结论" },
      { id: "se-e-2", time: "12-20 15:31", agentId: "claw-scientific-research", input: "抽取 1998 年产量试验的处理条件", symptom: "漏掉对照组设置" },
    ],
    datasetId: "ds-evidence-extract",
  },
];
