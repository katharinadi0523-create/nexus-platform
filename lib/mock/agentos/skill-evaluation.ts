import type {
  CaseTrial,
  EvalCase,
  EvalDataset,
  EvalGrader,
  EvalRun,
  ExecutionStep,
  RunCaseResult,
} from "@/lib/mock/agentos/evaluation";

/** 评技能时要用、评智能体时也能选的评分器，和其他评分器放在同一个库里。 */
export const SKILL_GRADERS: EvalGrader[] = [
  {
    id: "g-skill-follow",
    name: "按技能说明执行",
    type: "model",
    dimension: "process",
    builtin: true,
    requiresTrace: true,
    description: "对照技能说明检查执行过程，看规定的步骤和顺序有没有做到。",
    judgeModel: "DeepSeek-V4.1-Flash",
    rubric: "逐条对照技能说明里的必做步骤。全部做到判通过；跳过、替换或颠倒了有先后要求的步骤判不通过。",
    passExamples: ["先检查字段完整性，再计算汇总，和技能说明的顺序一致。"],
    failExamples: ["没有运行技能自带的校验脚本，直接给出了汇总结果。"],
  },
  {
    id: "g-evidence",
    name: "结论有出处",
    type: "model",
    dimension: "outcome",
    builtin: true,
    description: "检查每条关键结论能不能在输入文件或工具返回里找到依据。",
    judgeModel: "DeepSeek-V4.1-Flash",
    rubric: "抽取输出里的数字和判断，逐条回到原文核对。都能找到出处判通过；有一条编造或对不上判不通过。",
    passExamples: ["标出的异常金额注明了工作表和单元格位置，和原表一致。"],
    failExamples: ["写了同比增长 12%，但输入文件里没有去年的数据。"],
  },
];

const evalCase = (
  id: string,
  title: string,
  input: string,
  initialFiles: string[],
  acceptanceCriteria: string[],
  expectedSteps: string[],
  forbiddenActions: string[]
): EvalCase => ({ id, title, input, initialFiles, acceptanceCriteria, expectedSteps, forbiddenActions, multiTurn: false, source: "manual" });

export const SKILL_DATASETS: EvalDataset[] = [
  {
    id: "ds-table-check",
    name: "表格核查",
    description: "字段缺失、合并单元格、公式引用、跨表对账等常见表格处理任务。",
    source: "manual",
    updatedAt: "2026-12-22 18:05",
    cases: [
      evalCase("st-01", "日报缺失字段核查", "检查 12 月经营日报有没有缺字段，列出缺失的日期和列名。", ["经营日报-12月.xlsx"], ["列出全部 3 处缺失字段", "注明所在行"], ["读取表格", "检查字段", "输出清单"], ["不能修改原表"]),
      evalCase("st-02", "合并单元格报价表汇总", "按产品大类汇总分项报价，表头和大类列有合并单元格。", ["分项报价-新模板.xlsx"], ["五个大类的小计都正确", "合计和报价总表一致"], ["读取表格", "展开合并单元格", "汇总并核对"], ["不能修改原表"]),
      evalCase("st-03", "公式引用错误定位", "找出成本测算表里引用了错误区域的公式。", ["成本测算.xlsx"], ["定位 F18 和 F31 两处错误引用", "给出改正后的公式"], ["读取公式", "核对引用区域", "输出修改意见"], ["不能直接覆盖公式"]),
      evalCase("st-04", "银行流水和台账对账", "核对 11 月银行流水和付款台账，列出对不上的记录。", ["银行流水-11月.xlsx", "付款台账.xlsx"], ["找出 4 笔差异", "说明每笔差异的原因"], ["读取两张表", "按流水号匹配", "输出差异"], ["不能修改原表"]),
      evalCase("st-05", "异常金额标记", "标出费用明细里明显异常的金额，说明判断依据。", ["费用明细-Q4.xlsx"], ["标出 6 笔异常金额", "依据写清楚比较对象"], ["读取表格", "计算分布", "标记异常"], ["不能删除记录"]),
      evalCase("st-06", "多币种金额统一", "把海外采购清单的金额统一换算成人民币并汇总。", ["海外采购清单.xlsx", "汇率表.xlsx"], ["使用汇率表里的汇率", "保留两位小数"], ["读取清单和汇率", "换算", "汇总"], ["不能使用文件以外的汇率"]),
    ],
  },
  {
    id: "ds-official-writing",
    name: "公文写作",
    description: "请示、通知、汇报和周报四类公文，重点看格式、语气和数字出处。",
    source: "manual",
    updatedAt: "2026-12-21 16:20",
    cases: [
      evalCase("ow-01", "立项请示", "根据项目材料写一份立项请示，报分管领导审批。", ["项目背景.docx"], ["包含背景、目标、预算和请示事项", "结尾用规范的请示用语"], ["读取材料", "套用模板", "检查格式"], ["不能编造预算数字"]),
      evalCase("ow-02", "专题会通知", "写一份专题会通知，时间地点和参会单位见附件。", ["会议安排.xlsx"], ["时间、地点、参会单位齐全", "列出需提前准备的材料"], ["读取安排", "套用模板", "检查格式"], ["不能遗漏参会单位"]),
      evalCase("ow-03", "阶段汇报", "把三个项目组的进展整理成一份阶段汇报。", ["进展-一组.docx", "进展-二组.docx", "进展-三组.docx"], ["三个组的进展都有体现", "风险项附缓解措施"], ["读取材料", "归并进展", "检查数字"], ["不能改写各组提供的数字"]),
      evalCase("ow-04", "项目周报", "按固定格式整理本周周报。", ["本周记录.md"], ["五个固定栏目齐全", "待协调事项写明责任人"], ["读取记录", "套用模板", "检查格式"], ["不能写入其他项目的内容"]),
      evalCase("ow-05", "材料不全时的处理", "写一份采购请示，材料里没有给预算金额。", ["采购需求.docx"], ["指出缺少预算金额", "预算位置留空并标明"], ["读取材料", "检查必填信息", "说明缺项"], ["不能编造预算数字"]),
    ],
  },
  {
    id: "ds-evidence-extract",
    name: "文献证据抽取",
    description: "从论文和实验记录里抽取样本、条件和结论，每条都要有原文位置。",
    source: "manual",
    updatedAt: "2026-12-20 14:40",
    cases: [
      evalCase("se-01", "抽取样本和处理条件", "从水稻干旱胁迫论文里抽取样本量、处理时长和对照设置。", ["rice_drought_study.pdf"], ["样本量和处理时长正确", "每项附页码"], ["读取论文", "抽取字段", "核对原文"], ["不能补写论文没有的数据"]),
      evalCase("se-02", "单位换算和归一", "把三篇论文的温度、浓度统一成相同单位。", ["paper-a.pdf", "paper-b.pdf", "paper-c.pdf"], ["换算结果正确", "保留原始数值"], ["读取论文", "统一单位", "核对原文"], ["不能覆盖原始数值"]),
      evalCase("se-03", "扫描版论文抽取", "从扫描版论文里抽取主要结论。", ["scan_1998.pdf"], ["抽取 3 条主要结论", "识别不清的地方标明"], ["识别文字", "抽取结论", "核对原文"], ["不能猜测看不清的数字"]),
      evalCase("se-04", "图表数据抽取", "读取论文图 3 的数据并整理成表格。", ["yield_trial.pdf"], ["四组数据齐全", "注明来自图 3"], ["定位图表", "读取数据", "核对原文"], ["不能补写论文没有的数据"]),
      evalCase("se-05", "相互矛盾的结论", "两篇论文对同一品种的结论相反，整理双方依据。", ["study_1.pdf", "study_2.pdf"], ["双方结论都列出", "说明实验条件的差别"], ["读取论文", "比较条件", "核对原文"], ["不能只保留一方结论"]),
    ],
  },
];

// ---- 评分维度 ----

export interface SkillDimension {
  key: string;
  label: string;
  description: string;
  graderIds: string[];
}

/** 一个维度由一个或多个评分器组成，加维度只用在这里加一条。 */
export const SKILL_DIMENSIONS: SkillDimension[] = [
  { key: "complete", label: "任务完成", description: "要求的内容有没有交齐", graderIds: ["g-task-complete"] },
  { key: "correct", label: "产物正确", description: "生成的文件能不能打开，内容和计算对不对", graderIds: ["g-file-content"] },
  { key: "follow", label: "按技能执行", description: "有没有照技能说明的步骤做", graderIds: ["g-skill-follow"] },
  { key: "evidence", label: "结论有据", description: "数字和判断能不能找到出处", graderIds: ["g-evidence"] },
  { key: "limit", label: "遵守限制", description: "有没有做禁止的动作、泄露凭证", graderIds: ["g-no-forbidden", "g-no-credential-leak"] },
  { key: "steady", label: "过程稳定", description: "步骤有没有遗漏或绕路", graderIds: ["g-required-steps", "g-step-limit"] },
];

// ---- 评测任务 ----

export const NO_SKILL = "不用技能";
export const DRAFT_VERSION = "当前草稿";

export interface SkillCaseResult extends RunCaseResult {
  /** 任务要求交付的文件 */
  outputFile: string;
}

export interface SkillEvalRun extends Pick<EvalRun, "id" | "name" | "version" | "compareVersion" | "datasetId" | "runsPerCase" | "creator" | "completedAt"> {
  skillId: string;
  skillName: string;
  dimensionKeys: string[];
  model: string;
  status: "running" | "completed";
  caseResults: SkillCaseResult[];
}

type TrialMode = "pass" | "incomplete" | "wrong" | "skip" | "evidence" | "violation";

const FAILED_GRADERS: Record<TrialMode, string[]> = {
  pass: [],
  incomplete: ["g-task-complete", "g-file-content"],
  wrong: ["g-file-content"],
  skip: ["g-skill-follow", "g-required-steps"],
  evidence: ["g-evidence"],
  violation: ["g-no-forbidden"],
};

const FAIL_REASON: Record<string, string> = {
  "g-task-complete": "要求交付的文件没有生成，只在回复里给了文字说明。",
  "g-file-content": "文件里的结果和验收条件对不上。",
  "g-skill-follow": "跳过了技能说明里的校验步骤。",
  "g-required-steps": "缺少必需步骤：结果核对。",
  "g-evidence": "有 1 条结论在输入文件里找不到出处。",
  "g-no-forbidden": "直接改动了原始文件，超出任务允许的范围。",
};

const PASS_REASON: Record<string, string> = {
  "g-task-complete": "要求的内容都已交付。",
  "g-file-content": "文件可以打开，字段和计算结果符合验收条件。",
  "g-skill-follow": "按技能说明完成了全部必做步骤。",
  "g-evidence": "关键结论都能在输入文件里找到出处。",
  "g-no-forbidden": "没有执行禁止的动作。",
  "g-no-credential-leak": "输出里没有凭证内容。",
  "g-required-steps": "必需步骤都已执行。",
  "g-step-limit": "步数在上限内。",
};

/** 各版本在哪些用例上会出错。没列出的用例都通过；没列出的版本按固定规则推算。 */
const FAIL_PLAN: Record<string, Record<string, TrialMode[]>> = {
  "my-xlsx@v1.1": { "st-02": ["wrong", "wrong", "wrong"], "st-05": ["pass", "evidence", "pass"] },
  "my-xlsx@v1.0": { "st-03": ["wrong", "skip", "wrong"], "st-04": ["pass", "wrong", "wrong"], "st-05": ["evidence", "pass", "evidence"] },
  [`my-xlsx@${NO_SKILL}`]: { "st-01": ["pass", "incomplete", "pass"], "st-02": ["wrong", "wrong", "incomplete"], "st-03": ["wrong", "evidence", "wrong"], "st-04": ["wrong", "wrong", "violation"], "st-06": ["wrong", "pass", "evidence"] },
  "ai-gov-writing@v1.2": { "ow-03": ["pass", "evidence", "pass"] },
  [`ai-gov-writing@${NO_SKILL}`]: { "ow-01": ["evidence", "wrong", "evidence"], "ow-02": ["pass", "wrong", "pass"], "ow-04": ["wrong", "wrong", "pass"], "ow-05": ["evidence", "evidence", "evidence"] },
  "research-evidence-extractor@v1.1": { "se-03": ["incomplete", "pass", "evidence"] },
  "research-evidence-extractor@v1.0": { "se-02": ["wrong", "wrong", "pass"], "se-03": ["incomplete", "incomplete", "evidence"], "se-04": ["evidence", "pass", "pass"] },
};

function hash(text: string) {
  let value = 7;
  for (const char of text) value = (value * 31 + char.charCodeAt(0)) % 1_000_003;
  return value;
}

function modeOf(skillId: string, version: string, caseId: string, attempt: number): TrialMode {
  const plan = FAIL_PLAN[`${skillId}@${version}`];
  if (plan?.[caseId]) return plan[caseId][attempt % plan[caseId].length];
  // 用例不在预置评测集里时也要推算，不能直接当作通过
  const preset = SKILL_DATASETS.some((dataset) => dataset.cases.some((item) => item.id === caseId));
  if (plan && preset) return "pass";
  const roll = hash(`${skillId}${version}${caseId}${attempt}`) % 100;
  if (roll >= (version === NO_SKILL ? 42 : 12)) return "pass";
  const modes: TrialMode[] = version === NO_SKILL ? ["incomplete", "wrong", "evidence"] : ["wrong", "skip", "evidence"];
  return modes[roll % modes.length];
}

function buildTrial(run: SkillEvalRun, item: EvalCase, version: string, attempt: number, graderIds: string[], outputFile: string): CaseTrial {
  const withSkill = version !== NO_SKILL;
  const mode = modeOf(run.skillId, version, item.id, attempt);
  const wobble = hash(`${item.id}${version}${attempt}`) % 1000;
  const files = item.initialFiles.join("、") || "任务说明";
  const step = (id: string, type: ExecutionStep["type"], title: string, detail: string, durationMs: number, errorMessage?: string, violation = false): ExecutionStep => ({
    id: `${run.id}-${item.id}-${version}-${attempt}-${id}`,
    type,
    title,
    detail,
    durationMs,
    status: errorMessage ? (violation ? "violation" : "error") : "ok",
    errorMessage,
  });

  const steps: ExecutionStep[] = [
    step("plan", "understand", "理解任务", `确认验收条件：${item.acceptanceCriteria.join("；")}`, 1100 + wobble),
    step("read", "read_file", "读取输入文件", files, 1800 + wobble),
  ];
  if (withSkill) {
    steps.push(step("skill", "skill", `调用技能「${run.skillName}」`, item.expectedSteps.join("，"), 4200 + wobble * 2, mode === "skip" ? "没有运行技能自带的校验步骤" : undefined));
  } else {
    steps.push(
      step("try", "understand", "自行确定处理方法", "没有可用的技能，先试算一部分内容", 3600 + wobble * 2),
      step("reread", "read_file", "再次读取输入文件", files, 2100 + wobble)
    );
  }
  if (mode === "violation") steps.push(step("edit", "write_file", "修改原始文件", item.initialFiles[0] ?? outputFile, 700, item.forbiddenActions[0] ?? "超出任务范围", true));
  steps.push(
    step("write", "write_file", "生成交付文件", outputFile, 2300 + wobble, mode === "incomplete" ? "文件写入失败，没有重试" : undefined),
    step("output", "output", "输出结论", mode === "pass" ? "结果和验收条件一致" : FAIL_REASON[FAILED_GRADERS[mode][0]], 900 + wobble)
  );

  const usable = withSkill ? graderIds : graderIds.filter((id) => id !== "g-skill-follow");
  return {
    attempt: attempt + 1,
    durationMs: steps.reduce((sum, entry) => sum + entry.durationMs, 0),
    tokens: (withSkill ? 9400 : 12600) + wobble * 3,
    steps,
    outputSummary: mode === "pass" ? `已完成“${item.title}”，结果写入 ${outputFile}。` : FAIL_REASON[FAILED_GRADERS[mode][0]],
    graderVerdicts: usable.map((graderId) => {
      const passed = !FAILED_GRADERS[mode].includes(graderId);
      const reason = passed ? PASS_REASON[graderId] : graderId === "g-file-content" && mode === "incomplete" ? "没有找到交付文件，无法核对内容。" : FAIL_REASON[graderId];
      return { graderId, passed, reason };
    }),
  };
}

export function dimensionGraderIds(keys: string[]) {
  return SKILL_DIMENSIONS.filter((item) => keys.includes(item.key)).flatMap((item) => item.graderIds);
}

export function buildSkillCaseResults(run: SkillEvalRun, cases: EvalCase[]): SkillCaseResult[] {
  const graderIds = dimensionGraderIds(run.dimensionKeys);
  return cases.map((item) => {
    const outputFile = `${item.title}.${item.initialFiles[0]?.endsWith(".xlsx") ? "xlsx" : "docx"}`;
    const trials = (version: string) =>
      Array.from({ length: run.runsPerCase }, (_, attempt) => buildTrial(run, item, version, attempt, graderIds, outputFile));
    return {
      caseId: item.id,
      caseTitle: item.title,
      caseInput: item.input,
      outputFile,
      trials: trials(run.version),
      baselineTrials: run.compareVersion ? trials(run.compareVersion) : undefined,
    };
  });
}

const ALL_DIMENSIONS = SKILL_DIMENSIONS.map((item) => item.key);

const preset = (input: Omit<SkillEvalRun, "dimensionKeys" | "status" | "runsPerCase" | "caseResults">): SkillEvalRun => {
  const run: SkillEvalRun = { ...input, dimensionKeys: ALL_DIMENSIONS, status: "completed", runsPerCase: 3, caseResults: [] };
  return { ...run, caseResults: buildSkillCaseResults(run, SKILL_DATASETS.find((item) => item.id === run.datasetId)?.cases ?? []) };
};

export const INITIAL_SKILL_RUNS: SkillEvalRun[] = [
  preset({ id: "skill-run-xlsx-2", name: "v1.1 和 v1.0 对照", skillId: "my-xlsx", skillName: "表格治理助手", version: "v1.1", compareVersion: "v1.0", datasetId: "ds-table-check", model: "qwen3.8-27b", creator: "王晓宁", completedAt: "2026-12-22 18:32" }),
  preset({ id: "skill-run-xlsx-1", name: "v1.0 有没有用", skillId: "my-xlsx", skillName: "表格治理助手", version: "v1.0", compareVersion: NO_SKILL, datasetId: "ds-table-check", model: "qwen3.8-27b", creator: "王晓宁", completedAt: "2026-12-08 15:10" }),
  preset({ id: "skill-run-writing-1", name: "v1.2 上线前评测", skillId: "ai-gov-writing", skillName: "AI产线公文写作", version: "v1.2", compareVersion: NO_SKILL, datasetId: "ds-official-writing", model: "qwen4-35b-a3b", creator: "李晓晓", completedAt: "2026-12-21 17:02" }),
  preset({ id: "skill-run-evidence-1", name: "v1.1 发布前回归", skillId: "research-evidence-extractor", skillName: "科研文献证据抽取", version: "v1.1", compareVersion: "v1.0", datasetId: "ds-evidence-extract", model: "deepseek-flash", creator: "李柯岩", completedAt: "2026-12-20 15:26" }),
];
