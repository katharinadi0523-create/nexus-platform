import type { Project, ProjectMessage, ProjectTask, Suggestion, TaskTurn } from "@/components/claw-client/projects/project-types";
import { PERSONAL_CLAW, type WorkAgent } from "@/components/claw-client/work/work-agents";
import { LEAD_CLAW_ID, type WorkRun, type WorkStep } from "@/components/claw-client/work/work-types";
import { tenderFixSteps, TENDER_NOTE } from "./project-scripts";
import { stepsFor } from "./work-scripts";

const at = (value: string) => new Date(`${value}+08:00`).getTime();
const agent = (id: string, name: string, kind: WorkAgent["kind"]): WorkAgent => ({ ...PERSONAL_CLAW, id, name, kind });

const TENDER = agent("hosted-tender", "标书审查 Agent", "hosted");
const SUPPLIER = agent("a2a-supplier", "供应商询价 Agent", "a2a");
const ARCHIVER = agent("local-archiver", "归档助手", "local-cli");
const CODER = agent("local-code", "开发助手", "local-cli");
const DEPLOYER = agent("cli-deploy", "部署助手", "local-cli");
const RESEARCH_CLAW = "claw-research-pm";

const say = (text: string): WorkStep => ({ kind: "answer", id: "answer", text });
const think = (text: string): WorkStep => ({ kind: "thinking", id: "t1", seconds: 5, text });
const read = (name: string): WorkStep => ({ kind: "event", id: `read-${name}`, tool: "read_file", category: "read", name: `读取「${name}」`, runningName: `正在读取「${name}」`, ok: true });

function run(id: string, agentId: string, prompt: string, steps: WorkStep[], seconds: number, status: WorkRun["status"] = "done"): WorkRun {
  const waitingAt = steps.findIndex((step) => step.asks?.length);
  return {
    id,
    agentId,
    prompt,
    mode: "default",
    status,
    steps,
    shown: status === "done" ? steps.length : status === "waiting" ? waitingAt + 1 : 0,
    seconds,
    approved: status === "done" ? steps.filter((step) => step.asks?.length).map((step) => step.id) : [],
    denied: [],
  };
}

const turn = (value: WorkRun, start: string, end?: string, kind: TaskTurn["kind"] = "brief"): TaskTurn => ({ kind, from: "lead", run: value, at: at(start), finishedAt: end ? at(end) : undefined });
const task = (value: Pick<ProjectTask, "id" | "title" | "agentId" | "turns"> & Partial<ProjectTask>): ProjectTask => ({
  brief: value.turns[0].run.prompt,
  origin: "chat",
  mode: "default",
  allowed: [],
  idle: false,
  reported: true,
  closed: false,
  createdAt: value.turns[0].at,
  updatedAt: value.turns.at(-1)?.finishedAt ?? value.turns[0].at,
  ...value,
});
const lead = (id: string, time: string, who: string, text: string, rest: Partial<Extract<ProjectMessage, { kind: "lead" }>> = {}): ProjectMessage => ({ id, kind: "lead", at: at(time), run: run(`run-${id}`, who, "", [say(text)], 1), ...rest });

const KEY_POINTS = `# 招标文件要点

- 递交截止：2027-01-08 17:00
- 开标：2027-01-12
- 采购内容：GPU 服务器 16 台，1 月底到货
- 评分：商务 30，技术 50，服务 20
- 资格条款 12 条，不接受联合体投标
`;

const INTRO_BRIEF = "看项目的目标、说明和资料，想清楚先做哪几件事。";
const INTRO_TEXT = "招标文件和草稿看过了。1 月 8 日 17:00 截止，资格条款有 12 条，草稿里只写了 7 条的证明。";
const POINTS_BRIEF = "把招标文件的时间、评分和资格条款整理成一页。";
const POINTS_TEXT = "递交截止 1 月 8 日 17:00，开标 1 月 12 日。商务 30 分、技术 50 分、服务 20 分。";
const CHECK_BRIEF = "对照招标文件，逐条核对资格要求，列出不满足的条款和补救办法。";
const QUOTE_BRIEF = "向三家供应商询 16 台 GPU 服务器的含税单价、交期和报价有效期，汇总成一张表。";
const FIND_BRIEF = "把去年华东区的标书找出来，按年份和客户整理成目录，用来参考格式。";
const TEST_BRIEF = "把门户的测试跑通，有失败就修好。";
const DEPLOY_BRIEF = "把通过测试的版本部署到测试环境，确认服务正常。";
const REGRESSION_BRIEF = "跑一遍门户的测试，有失败就在本机分支上修好。";

const keyPoints = { id: "pf-4", name: "招标文件要点.md", size: "1 KB", by: "我的Claw", at: at("2026-12-22T17:52"), content: KEY_POINTS };
const pointSteps: WorkStep[] = [
  read("招标文件.pdf"),
  { kind: "delivery", id: "file", tool: "deliver", ok: true, card: { type: "file", title: keyPoints.name, format: "md", size: keyPoints.size, content: KEY_POINTS } },
  say(`${POINTS_TEXT}资格条款 12 条，不接受联合体投标。`),
];
const review = tenderFixSteps().find((step) => step.kind === "delivery");
const reviewFile = { id: "pf-5", name: "资格要求核对.md", size: "2 KB", by: TENDER.name, at: at("2026-12-22T17:58"), content: review?.kind === "delivery" ? review.card.content : "" };
const regressionSteps: WorkStep[] = [
  { kind: "event", id: "test", tool: "execute", category: "run", name: "运行测试 npm test", runningName: "正在运行测试", ok: true, detail: { type: "command", command: "npm test", output: "Test Files  42 passed\nTests  130 passed", exitCode: 0 } },
  say("130 条测试全部通过，没有改代码。"),
];

const TENDER_NEXT: Suggestion[] = [
  { id: "s0", title: "整理招标文件要点", agentId: LEAD_CLAW_ID, brief: POINTS_BRIEF, reason: "后面每个任务都要用到时间和评分标准" },
  { id: "s1", title: "核对资格要求", agentId: TENDER.id, brief: CHECK_BRIEF, reason: "资格不满足会直接废标，补材料要时间" },
];
const DEPLOY_NEXT: Suggestion = { id: "deploy", title: "部署到测试环境", agentId: DEPLOYER.id, brief: DEPLOY_BRIEF, reason: "测试通过了，可以部署" };

export const PROJECTS: Project[] = [
  {
    id: "project-tender",
    title: "华东智算中心投标",
    goal: "1 月 8 日前交出能通过资格审查的投标文件",
    instructions: "金额一律写含税价。\n对外发出去的内容先给我看。\n资格证明材料以“资料”里的最新版本为准。",
    leadId: LEAD_CLAW_ID,
    members: [
      { agentId: TENDER.id, duty: "核对标书的资格条款和格式" },
      { agentId: SUPPLIER.id, duty: "向供应商询价、收集报价" },
      { agentId: "local-doc-writer", duty: "写说明文档" },
      { agentId: ARCHIVER.id, duty: "找历史标书和归档资料" },
    ],
    paused: false,
    updatedAt: at("2026-12-23T09:50"),
    files: [
      { id: "pf-3", name: "设备清单.xlsx", size: "38 KB", by: "你", at: at("2026-12-23T09:30") },
      keyPoints,
      { id: "pf-2", name: "投标文件草稿.docx", size: "860 KB", by: "你", at: at("2026-12-22T17:38") },
      { id: "pf-1", name: "招标文件.pdf", size: "4.2 MB", by: "你", at: at("2026-12-22T17:38") },
    ],
    memories: [
      { id: "mem-3", text: "GPU 服务器按 16 台算，以 12 月 23 日的设备清单为准。", source: "主对话", at: at("2026-12-23T09:32") },
      { id: "mem-2", text: "资格条款还差 3 条：ISO 27001 续证受理回执、“苏州园区算力中心”的验收单、删掉草稿第 2.3 节的合作单位。", source: "任务“核对资格要求”", at: at("2026-12-22T17:58"), taskId: "pt-2" },
      { id: "mem-1", text: POINTS_TEXT, source: "任务“整理招标文件要点”", at: at("2026-12-22T17:52"), taskId: "pt-1" },
    ],
    schedules: [{ id: "sch-1", title: "每日进度汇总", content: "汇总今天的进展，列出要我处理的事。", repeat: "每个工作日", time: "18:00", enabled: true, lastRunAt: at("2026-12-22T18:00") }],
    messages: [
      lead("pm-1", "2026-12-22T17:40", LEAD_CLAW_ID, "我先看一遍目标和资料，看完给你几件可以先做的事。", { taskIds: ["pt-0"] }),
      { id: "pm-2", kind: "report", at: at("2026-12-22T17:45"), taskId: "pt-0", text: `${INTRO_TEXT}可以先做这几件：`, files: [], suggestions: TENDER_NEXT, started: ["s0", "s1"] },
      lead("pm-3", "2026-12-22T17:46", LEAD_CLAW_ID, "开了 2 个任务，同时做。", { taskIds: ["pt-1", "pt-2"] }),
      { id: "pm-4", kind: "report", at: at("2026-12-22T17:52"), taskId: "pt-1", text: POINTS_TEXT, files: [keyPoints] },
      { id: "pm-5", kind: "report", at: at("2026-12-22T17:58"), taskId: "pt-2", text: "12 条资格条款里 9 条满足，3 条要处理。", files: [reviewFile] },
      lead("pm-6", "2026-12-22T17:58", LEAD_CLAW_ID, "2 个任务都有结果了，要你定的有 1 件：\n1. 向项目经理要“苏州园区算力中心”的验收单；要不到就换成“无锡超算扩容”。", { summaryOf: "pb-1" }),
      { id: "pm-7", kind: "user", at: at("2026-12-23T09:31"), text: "设备清单更新了，服务器从 12 台改成 16 台，新的放进资料了。" },
      lead("pm-8", "2026-12-23T09:32", LEAD_CLAW_ID, "收到，我记下来了，后面的任务都按 16 台算。"),
      { id: "pm-9", kind: "user", at: at("2026-12-23T09:48"), text: "问三家供应商要 16 台 GPU 服务器的报价。另外把去年华东区的标书找出来，我要参考格式。" },
      lead("pm-10", "2026-12-23T09:49", LEAD_CLAW_ID, "开了 2 个任务，同时做。归档助手 现在离线，可以等它上线，也可以换一个 Agent。", { taskIds: ["pt-3", "pt-4"] }),
    ],
    tasks: [
      task({ id: "pt-0", title: "看目标和资料", agentId: LEAD_CLAW_ID, closed: true, turns: [turn(run("tr-0", LEAD_CLAW_ID, INTRO_BRIEF, [think("先看目标和说明，再看资料。"), read("招标文件.pdf"), read("投标文件草稿.docx"), say(INTRO_TEXT)], 38), "2026-12-22T17:40", "2026-12-22T17:45")] }),
      task({ id: "pt-1", title: "整理招标文件要点", agentId: LEAD_CLAW_ID, closed: true, batchId: "pb-1", turns: [turn(run("tr-1", LEAD_CLAW_ID, POINTS_BRIEF, pointSteps, 74), "2026-12-22T17:46", "2026-12-22T17:52")] }),
      task({
        id: "pt-2", title: "核对资格要求", agentId: TENDER.id, batchId: "pb-1",
        turns: [
          turn(run("tr-2", TENDER.id, CHECK_BRIEF, stepsFor(TENDER, CHECK_BRIEF), 168), "2026-12-22T17:46", "2026-12-22T17:55"),
          turn(run("tr-3", TENDER.id, TENDER_NOTE, tenderFixSteps(), 52), "2026-12-22T17:56", "2026-12-22T17:58", "redo"),
        ],
      }),
      task({ id: "pt-3", title: "向供应商询价", agentId: SUPPLIER.id, reported: false, batchId: "pb-2", turns: [turn(run("tr-4", SUPPLIER.id, QUOTE_BRIEF, stepsFor(SUPPLIER, QUOTE_BRIEF), 32, "waiting"), "2026-12-23T09:49")] }),
      task({ id: "pt-4", title: "找出往年的标书", agentId: ARCHIVER.id, reported: false, batchId: "pb-2", turns: [turn(run("tr-5", ARCHIVER.id, FIND_BRIEF, stepsFor(ARCHIVER, FIND_BRIEF), 0, "offline"), "2026-12-23T09:49")] }),
    ],
  },
  {
    id: "project-portal",
    title: "客户门户改版",
    goal: "1 月中旬上线新版首页和登录页",
    instructions: "代码改动先在本机分支上做，不要直接推到主分支。",
    leadId: RESEARCH_CLAW,
    members: [
      { agentId: CODER.id, duty: "改代码、跑测试" },
      { agentId: DEPLOYER.id, duty: "部署测试环境、看日志" },
    ],
    paused: false,
    updatedAt: at("2026-12-23T09:08"),
    files: [{ id: "qf-1", name: "首页改版说明.docx", size: "120 KB", by: "你", at: at("2026-12-21T14:10") }],
    memories: [{ id: "qmem-1", text: "日期统一按北京时间显示，处理函数在 src/utils/date.ts。", source: "任务“把门户的测试跑通”", at: at("2026-12-22T19:40"), taskId: "qt-1" }],
    schedules: [{ id: "qsch-1", title: "每日回归测试", content: REGRESSION_BRIEF, repeat: "每个工作日", time: "09:00", enabled: true, lastRunAt: at("2026-12-23T09:00") }],
    messages: [
      { id: "qm-1", kind: "user", at: at("2026-12-22T19:30"), text: "把门户的测试跑通，通过后部署到测试环境。" },
      lead("qm-2", "2026-12-22T19:31", RESEARCH_CLAW, "交给 开发助手 来做。“部署到测试环境”要看结果再定，先不开。", { taskIds: ["qt-1"] }),
      { id: "qm-3", kind: "report", at: at("2026-12-22T19:40"), taskId: "qt-1", text: "130 条测试全部通过，改了 src/utils/date.ts 一个文件，还没有提交。", files: [], suggestions: [DEPLOY_NEXT], started: ["deploy"] },
      lead("qm-4", "2026-12-22T19:44", RESEARCH_CLAW, "开始做“部署到测试环境”。", { taskIds: ["qt-2"] }),
      { id: "qm-5", kind: "report", at: at("2026-12-22T19:48"), taskId: "qt-2", text: "测试环境已更新到 1.8.3，两个实例都正常。", files: [] },
      { id: "qm-6", kind: "event", at: at("2026-12-23T09:00"), text: "定时任务“每日回归测试”开始了" },
      lead("qm-7", "2026-12-23T09:00", RESEARCH_CLAW, "交给 开发助手 来做。", { taskIds: ["qt-3"], origin: "schedule" }),
      { id: "qm-8", kind: "report", at: at("2026-12-23T09:08"), taskId: "qt-3", text: "130 条测试全部通过，没有改代码。", files: [] },
    ],
    tasks: [
      task({ id: "qt-1", title: "把门户的测试跑通", agentId: CODER.id, closed: true, turns: [turn(run("qr-1", CODER.id, TEST_BRIEF, stepsFor(CODER, TEST_BRIEF), 412), "2026-12-22T19:31", "2026-12-22T19:40")] }),
      task({ id: "qt-2", title: DEPLOY_NEXT.title, agentId: DEPLOYER.id, closed: true, turns: [turn(run("qr-2", DEPLOYER.id, DEPLOY_BRIEF, stepsFor(DEPLOYER, DEPLOY_BRIEF), 96), "2026-12-22T19:44", "2026-12-22T19:48")] }),
      task({ id: "qt-3", title: "每日回归测试", agentId: CODER.id, origin: "schedule", closed: true, turns: [turn(run("qr-3", CODER.id, REGRESSION_BRIEF, regressionSteps, 288), "2026-12-23T09:00", "2026-12-23T09:08")] }),
    ],
  },
];
