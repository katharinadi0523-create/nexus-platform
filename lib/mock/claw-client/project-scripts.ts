import { findWorkAgent, mentionedAgents, nameWithDevice, type WorkAgent } from "@/components/claw-client/work/work-agents";
import { stuckOnApproval } from "@/components/claw-client/work/run-engine";
import type { WorkStep } from "@/components/claw-client/work/work-types";
import { currentTurn, runText, taskFiles, taskState, type LeadAction, type Project, type ProjectTask, type Suggestion, type TaskPlan } from "@/components/claw-client/projects/project-types";
import { stepsFor, titleFrom } from "./work-scripts";

/** 演示用：主 Agent 怎么开任务、派给谁、怎么看汇报、怎么跟你说。 */

const QUOTE_TOTAL = `方案,供应商,单价（含税，万元）,数量,总价（含税，万元）,交期（天）
A,甲,86.4,16,1382.4,35
B,乙,82.9,16,1326.4,50
C,丙,88.0,16,1408.0,28
`;

const QUOTE_NOTE = `# 服务器报价说明

以下金额均为含税价。

- 数量：16 台 GPU 服务器
- 推荐方案 A：供应商甲，单价 86.4 万元，总价 1382.4 万元，交期 35 天
- 备选方案 C：供应商丙，单价 88.0 万元，总价 1408.0 万元，交期 28 天
- 方案 B 价格最低，但交期 50 天，赶不上 1 月底到货
`;

const TENDER_REVIEW_V2 = `# 资格要求核对

| 要求 | 现状 | 怎么补 |
|---|---|---|
| ISO 27001 证书在有效期内 | 证书 2027-01-05 到期，早于开标日 | 附续证受理回执 |
| 近三年同类项目不少于 3 个 | 有 4 个，其中“苏州园区算力中心”没有验收单 | 向项目经理要验收单；要不到就换成“无锡超算扩容” |
| 不接受联合体投标 | 草稿第 2.3 节写了合作单位 | 删除第 2.3 节 |

其余 9 条满足。
`;

const ARCHIVE_LIST = `# 往年标书目录（华东区，2025 年）

| 客户 | 项目 | 结果 |
|---|---|---|
| 苏州园区 | 算力中心一期 | 中标 |
| 无锡超算 | 扩容 | 中标 |
| 南京软件谷 | 智算平台 | 未中标 |
| 杭州未来科技城 | 训练集群 | 中标 |
`;

const TITLE = {
  intro: "看目标和资料",
  quote: "向供应商询价",
  total: "算服务器总价",
  note: "写报价说明",
  archive: "找出往年的标书",
  tender: "核对资格要求",
  deploy: "部署到测试环境",
  timeline: "排时间安排",
  checklist: "列出要准备的资料",
};

const QUOTE_FILE = "服务器报价对比.csv";

/** 每个 Agent 的默认分工，加进项目时先填上，可以改。 */
const DEFAULT_DUTY: Record<string, string> = {
  "hosted-tender": "核对标书的资格条款和格式",
  "a2a-supplier": "向供应商询价、收集报价",
  "cli-deploy": "部署测试环境、看日志",
  "local-code": "改代码、跑测试",
  "local-doc-writer": "写说明文档",
  "local-archiver": "找历史标书和归档资料",
  "claw-ops-watch": "盯服务状态、处理告警",
  "claw-office-assist": "整理会议纪要和通知",
  "claw-risk-review": "审核合同和条款风险",
  "claw-research-pm": "整理需求、跟进研发进度",
};

export const defaultDuty = (agentId: string) => DEFAULT_DUTY[agentId] ?? "";

/** 在平台上运行的能读项目资料和记忆，本机和外部的只拿到说明和点到的文件。 */
export const readsProject = (agent: WorkAgent) => agent.kind === "personal" || agent.kind === "claw" || agent.kind === "hosted";

interface TeamMember extends WorkAgent {
  duty: string;
}

function teamOf(project: Project, agents: WorkAgent[]): TeamMember[] {
  return project.members.flatMap((member) => {
    const agent = agents.find((item) => item.id === member.agentId);
    return agent ? [{ ...agent, duty: member.duty }] : [];
  });
}

const isCoder = (agent: WorkAgent) => agent.kind === "local-cli" && !["local-doc-writer", "local-archiver", "cli-deploy"].includes(agent.id);

/** 分工和这句话有没有共同的词。 */
function dutyMatches(duty: string, text: string) {
  const words = duty.split(/[、，。,\s]+/).flatMap((part) => Array.from({ length: Math.max(0, part.length - 1) }, (_, index) => part.slice(index, index + 2)));
  return words.some((word) => !/[的和了做]/.test(word) && text.includes(word));
}

const hasQuotes = (project: Project) => project.files.some((file) => file.name === QUOTE_FILE) || project.tasks.some((task) => taskFiles(task, "").some((file) => file.name === QUOTE_FILE));

/** 一段话说的是哪件事、归谁做。没有对得上的成员，就由主 Agent 自己做。 */
function planPart(project: Project, text: string, team: TeamMember[]): TaskPlan | undefined {
  const owner = (match: (agent: TeamMember) => boolean) => {
    const found = team.filter(match);
    return (found.find((agent) => agent.online) ?? found[0])?.id ?? project.leadId;
  };
  const byId = (id: string) => (agent: WorkAgent) => agent.id === id;
  const wantsTotal = /总价|报价说明/.test(text) || (/算|说明/.test(text) && /报价/.test(text));
  const writeNote = (reason: string): Suggestion => ({ id: "note", title: TITLE.note, agentId: owner(byId("local-doc-writer")), brief: "按 16 台算出甲、乙、丙三家的含税总价，写一份报价说明，给出推荐方案和备选方案。单价和交期：甲 86.4 万、35 天；乙 82.9 万、50 天；丙 88.0 万、28 天。", reason });

  if (/询价|供应商|采购|报价/.test(text) && !(wantsTotal && hasQuotes(project))) {
    return { title: TITLE.quote, agentId: owner(byId("a2a-supplier")), brief: "向三家供应商询 16 台 GPU 服务器的含税单价、交期和报价有效期，汇总成一张表。", next: wantsTotal ? [writeNote("报价齐了，可以按 16 台算总价")] : undefined };
  }
  if (wantsTotal) return /说明|文档|写/.test(text) ? writeNote("") : { title: TITLE.total, agentId: project.leadId, brief: "按 16 台算出每家的含税总价，标出赶不上到货时间的。" };
  if (/去年|往年|历史|归档/.test(text)) return { title: TITLE.archive, agentId: owner(byId("local-archiver")), brief: "把去年华东区的标书找出来，按年份和客户整理成目录，用来参考格式。" };
  if (/资格|招标|投标|标书/.test(text)) return { title: TITLE.tender, agentId: owner(byId("hosted-tender")), brief: "对照招标文件，逐条核对资格要求，列出不满足的条款和补救办法。" };
  const deploy: Suggestion = { id: "deploy", title: TITLE.deploy, agentId: owner(byId("cli-deploy")), brief: "把通过测试的版本部署到测试环境，确认服务正常。", reason: "测试通过了，可以部署" };
  const deploying = /部署|上线|发布|重启/.test(text);
  if (/代码|测试(?!环境)|报错|登录|首页|页面|接口|依赖|修复|白屏/.test(text)) return { title: titleFrom(text), agentId: owner(isCoder), brief: text, next: deploying ? [deploy] : undefined };
  if (deploying) return { title: deploy.title, agentId: deploy.agentId, brief: text };
  const member = team.find((agent) => agent.online && dutyMatches(agent.duty, text));
  return member ? { title: titleFrom(text), agentId: member.id, brief: text } : undefined;
}

/** 一句话里有几件事，就开几个任务。每个任务各做各的。 */
function splitWork(project: Project, text: string, team: TeamMember[]): TaskPlan[] {
  const blocks = text.split(/[；;\n]+|(?:^|[。，,])\s*(?:另外|还有|同时)[，,]?/).map((part) => part.replace(/^\s*\d+[.、]\s*/, "").trim()).filter(Boolean);
  return blocks.reduce<TaskPlan[]>((plans, block) => {
    const plan = planPart(project, block, team) ?? { title: titleFrom(block), agentId: project.leadId, brief: block };
    return plans.some((item) => item.title === plan.title) ? plans : [...plans, plan];
  }, []);
}

const answer = (text: string, deniedText?: string): WorkStep => ({ kind: "answer", id: "answer", text, deniedText });
const think = (text: string, seconds = 4): WorkStep => ({ kind: "thinking", id: "t1", seconds, text });
const read = (name: string): WorkStep => ({ kind: "event", id: `read-${name}`, tool: "read_file", category: "read", name: `读取「${name}」`, runningName: `正在读取「${name}」`, ok: true });
const deliver = (title: string, content: string, needs?: string): WorkStep => ({ kind: "delivery", id: "file", needs, tool: "deliver", ok: true, card: { type: "file", title, format: title.split(".").pop() ?? "md", size: content.length > 200 ? "2 KB" : "1 KB", content } });

function statusReport(project: Project, agents: WorkAgent[]) {
  if (!project.tasks.length) return "还没有开始任何任务。告诉我第一件要做的事。";
  const lines = project.tasks.map((task) => {
    const agent = findWorkAgent(agents, task.agentId);
    const state = {
      approve: "停下来等你批准",
      offline: `${nameWithDevice(agent)} 离线，还没有开始`,
      ready: "有结果了，等你看",
      running: "进行中",
      reporting: "刚做完，我在看结果",
      stopped: "已停止",
      idle: "还没有接着做",
      done: "已完成",
    }[taskState(task)];
    return `- ${task.title}：${state}`;
  });
  return `目前有 ${project.tasks.length} 个任务：\n${lines.join("\n")}`;
}

const REPEAT = /每天|每日|每个?工作日|每周[一二三四五六日天]|每月\s?\d{0,2}\s?[日号]?/;

/** “每个工作日 9 点跑一遍测试”这样的话，建成定时任务。 */
function scheduleFrom(text: string): LeadAction["schedule"] {
  const repeat = text.match(REPEAT)?.[0];
  if (!repeat) return undefined;
  const clock = text.match(/(上午|下午|晚上|早上)?\s*(\d{1,2})\s*(?:[:：]\s*(\d{2})|点\s*(半)?)/);
  const hour = clock ? (Number(clock[2]) + (/下午|晚上/.test(clock[1] ?? "") && Number(clock[2]) < 12 ? 12 : 0)) % 24 : 9;
  const minute = clock?.[3] ?? (clock?.[4] ? "30" : "00");
  const content = text.replace(REPEAT, "").replace(clock?.[0] ?? "", "").replace(/^[\s，,的都]+/, "").trim() || text;
  return { title: titleFrom(content, 14), content, repeat: repeat.replace("每日", "每天").replace(/^每工作日/, "每个工作日"), time: `${String(hour).padStart(2, "0")}:${minute}` };
}

/** 这句话说的是哪个已有的任务。要点到任务名或它交出来的文件名。 */
function followTarget(project: Project, text: string) {
  if (!/改|补|加|删|换|重做|重新/.test(text)) return undefined;
  return project.tasks.findLast((task) => currentTurn(task).run.status === "done" && (text.includes(task.title) || taskFiles(task, "").some((file) => text.includes(file.name) || text.includes(file.name.replace(/\.\w+$/, "")))));
}

/** 主 Agent 收到一句话后怎么回、开哪些任务。 */
export function planWork(project: Project, text: string, agents: WorkAgent[]): { steps: WorkStep[]; action?: LeadAction } {
  const note = text.match(/^(?:请|帮我)?(?:记住|记一下|记下)[，,：:\s]*([\s\S]+)/)?.[1];
  if (note) return { steps: [answer("记下了，后面的任务都按这个来。")], action: { memory: note } };
  const schedule = scheduleFrom(text);
  if (schedule) return { steps: [answer(`建好了：${schedule.repeat} ${schedule.time}，“${schedule.content}”。需要批准的操作照样会停下来问你。`)], action: { schedule } };
  if (/进展|进度|做到哪|怎么样了/.test(text)) return { steps: [answer(statusReport(project, agents))] };
  if (/(更新了|改成了?|换成了?|定为|确认了)/.test(text) && !/(^|[，,。])(把|帮|请|给|将)/.test(text)) return { steps: [answer("收到，我记下来了，后面的任务都按这个来。")], action: { memory: text } };

  const follow = followTarget(project, text);
  if (follow) {
    const agent = findWorkAgent(agents, follow.agentId);
    return { steps: [answer(`${agent.id === project.leadId ? "我" : `让 ${agent.name} `}在“${follow.title}”里接着改。`)], action: { follow: { taskId: follow.id, text } } };
  }

  const team = teamOf(project, agents);
  const { mentioned, rest } = mentionedAgents(text, team);
  const tasks: TaskPlan[] = mentioned.length ? mentioned.map((agent) => ({ title: titleFrom(rest), agentId: agent.id, brief: rest || text })) : splitWork(project, text, team);
  const mine = tasks.filter((task) => task.agentId === project.leadId);
  const offline = tasks.map((task) => findWorkAgent(agents, task.agentId)).filter((agent) => !agent.online);
  const later = tasks.flatMap((task) => task.next ?? []);
  const who = tasks.length > 1 ? `开了 ${tasks.length} 个任务，同时做。` : mine.length ? "这件事我自己做，开了一个任务。" : `交给 ${findWorkAgent(agents, tasks[0].agentId).name} 来做。`;
  return {
    steps: [
      think(mentioned.length ? `指定了 ${mentioned.map((agent) => agent.name).join("、")} 来做，直接派过去。` : mine.length ? "成员里没有分工对得上的，我自己开任务做。" : "按分工派给对应的成员。"),
      answer([who, later.length ? `${later.map((item) => `“${item.title}”`).join("、")}要看结果再定，先不开。` : "", offline.length ? `${offline.map((agent) => agent.name).join("、")} 现在离线，可以等它上线，也可以换一个 Agent。` : ""].filter(Boolean).join("")),
    ],
    action: { tasks },
  };
}

export const hasMaterial = (project: Project) => Boolean(project.goal || project.instructions || project.files.length || project.tasks.length);

/** 新项目开场：有资料就先开一个任务去看，什么都没有就问第一件事。 */
export function openProject(project: Project): { steps: WorkStep[]; action?: LeadAction } {
  if (!hasMaterial(project)) return { steps: [answer("先告诉我第一件要做的事，一件或者几件都行。资料可以随时放进来。")] };
  return {
    steps: [answer("我先看一遍目标和资料，看完给你几件可以先做的事。")],
    action: { tasks: [{ title: TITLE.intro, agentId: project.leadId, brief: "看项目的目标、说明和资料，想清楚先做哪几件事。" }] },
  };
}

/** 看完资料后建议先做的几件事：先用上成员，不够的主 Agent 自己做。 */
function firstSuggestions(project: Project, agents: WorkAgent[]): Suggestion[] {
  const team = teamOf(project, agents);
  const has = (id: string) => team.some((agent) => agent.id === id && agent.online);
  const about = `${project.title}${project.goal}`;
  const topics: Array<[show: boolean, text: string, reason: string]> = [
    [has("hosted-tender") || /投标|标书|招标/.test(about), "核对资格要求", "资格不满足会直接废标，补材料要时间"],
    [has("a2a-supplier"), "向供应商询价", "报价要等供应商回复，越早发越好"],
    [team.some((agent) => agent.online && isCoder(agent)), "跑一遍测试，把失败的修好", "先知道现在的代码是不是好的"],
    [has("local-archiver"), "整理往年的历史资料", "可以参考以前的格式和写法"],
  ];
  const matched = topics.flatMap<Suggestion>(([show, text, reason], index) => {
    const plan = show ? planPart(project, text, team) : undefined;
    return plan ? [{ ...plan, id: `s${index}`, reason }] : [];
  });
  const own: Suggestion[] = [
    { id: "timeline", title: TITLE.timeline, agentId: project.leadId, brief: "按目标倒推，排出分几个阶段、每个阶段做到什么算完成。", reason: "先知道时间够不够" },
    { id: "checklist", title: TITLE.checklist, agentId: project.leadId, brief: "按目标列出需要准备的资料，标出已经有的和还缺的。", reason: "缺的资料可以早点去要" },
  ];
  return [...matched, ...own].slice(0, 3);
}

function ownSteps(project: Project, plan: Pick<TaskPlan, "title" | "brief">): WorkStep[] {
  const files = project.files.slice(0, 3).map((file) => read(file.name));
  if (plan.title === TITLE.intro) {
    const moved = project.tasks.filter((task) => task.origin === "moved").map((task) => `移进来的“${task.title}”看过了。`);
    const seen = [project.files.length ? `资料看完了，一共 ${project.files.length} 份。` : "", ...moved, project.goal ? "" : "还没有写目标，可以在项目设置里补上。"].filter(Boolean).join("");
    return [think("先看目标和说明，再看资料。"), ...files, answer(seen || "目标看过了。资料里还没有文件，先按目标来。")];
  }
  if (plan.title === TITLE.archive) return [read("往年标书"), deliver("往年标书目录.md", ARCHIVE_LIST), answer("资料库里找到 4 份去年华东区的标书，已按客户整理成目录。")];
  if (plan.title === TITLE.timeline) {
    const table = `# 时间安排\n\n目标：${project.goal || project.title}\n\n| 阶段 | 做什么 | 完成标志 |\n|---|---|---|\n| 1 | 收齐资料，确认范围 | 资料清单里没有缺项 |\n| 2 | 做出初稿 | 每一项都有内容 |\n| 3 | 检查和修改 | 没有未处理的问题 |\n| 4 | 交付 | 目标达成 |\n`;
    return [think("从目标往回推，先分阶段。"), ...files, deliver("时间安排.md", table), answer("分成 4 个阶段：收资料、出初稿、检查修改、交付。每个阶段都写了做到什么算完成。")];
  }
  if (plan.title === TITLE.checklist) {
    const have = project.files.map((file) => `| ${file.name} | 已经有 |`).join("\n");
    return [think("对照目标，看需要哪些资料。"), ...files, deliver("资料清单.md", `# 要准备的资料\n\n| 资料 | 现状 |\n|---|---|\n${have ? `${have}\n` : ""}| 范围和要求的原文 | 需要你提供 |\n| 以前做过的类似成果 | 需要你提供 |\n`), answer("列好了，还缺 2 份要你提供：范围和要求的原文，以前做过的类似成果。")];
  }
  if (plan.title === TITLE.total) return [read(QUOTE_FILE), deliver("总价测算.csv", QUOTE_TOTAL), answer("16 台含税总价：甲 1382.4 万，乙 1326.4 万，丙 1408.0 万。乙的交期 50 天，赶不上 1 月底到货。")];
  if (plan.title === TITLE.note) return [think("先按 16 台算总价，再写说明。"), deliver("服务器报价说明.md", QUOTE_NOTE), answer("报价说明写好了：推荐甲，总价 1382.4 万；备选丙，总价 1408.0 万。金额都标明是含税价。")];
  if (plan.title === TITLE.tender) return [think("先列出招标文件里的资格条款，再逐条对照。", 7), ...files, deliver("资格要求核对.md", TENDER_REVIEW_V2), answer(TENDER_ANSWER)];
  const search: WorkStep = { kind: "event", id: "search", tool: "search", category: "search", name: "查找项目资料", runningName: "正在查找项目资料", ok: true };
  if (/写|列|拟|定|排|做|整理|起草|汇总/.test(plan.brief)) {
    const name = titleFrom(plan.brief, 14).replace("…", "");
    return [think(`理解要求：${plan.brief}`), search, deliver(`${name}.md`, `# ${name}\n\n要求：${plan.brief}\n\n这是按项目目标和说明写的第一稿。\n`), answer("第一稿好了，哪里不合适直接说，我接着改。")];
  }
  return [think(`理解要求：${plan.brief}`), search, answer("看完了，没有发现要你处理的问题。")];
}

const DRAFT = "投标文件草稿.docx";

/** 是不是完整的资格核对。只问标书里的某一处，不算。 */
const isTender = (plan: Pick<TaskPlan, "title" | "brief">) => plan.title === TITLE.tender || /资格/.test(plan.brief);

/** 标书审查 Agent 只读项目资料里真的有的文件，只答问到的事。 */
function tenderWork(project: Project, plan: Pick<TaskPlan, "title" | "brief">, agent: WorkAgent): WorkStep[] {
  const files = project.files.slice(0, 3).map((file) => read(file.name));
  if (isTender(plan)) {
    const [first, ...rest] = stepsFor(agent, plan.brief).filter((step) => step.kind !== "event" || step.category !== "read");
    return [first, ...files, ...rest];
  }
  if (/2\.3|合作单位|联合体/.test(plan.brief) && project.files.some((file) => file.name === DRAFT)) return [read(DRAFT), answer("第 2.3 节还写着合作单位。招标文件不接受联合体，这一节要删掉。")];
  return ownSteps(project, plan);
}

/** 一个任务从头做的过程。 */
export function stepsForTask(project: Project, plan: Pick<TaskPlan, "title" | "brief">, agent: WorkAgent): WorkStep[] {
  if (agent.id === project.leadId) return ownSteps(project, plan);
  if (agent.id === "hosted-tender") return tenderWork(project, plan, agent);
  if (agent.id === "local-doc-writer" && !/接口|文档/.test(plan.brief)) {
    const quote = plan.title === TITLE.note;
    const name = quote ? "服务器报价说明.md" : `${titleFrom(plan.brief, 14).replace("…", "")}.md`;
    const content = quote ? QUOTE_NOTE : `# ${name.replace(".md", "")}\n\n要求：${plan.brief}\n`;
    return [
      think(quote ? "先按 16 台算总价，再写说明。" : `理解要求：${plan.brief}`),
      {
        kind: "event", id: "write", tool: "write_file", category: "edit", name: `写入「${name}」`, runningName: `正在写入「${name}」`, ok: true,
        detail: { type: "file", path: `~/work/docs/${name}`, content },
        asks: [{ category: "file", question: "允许写入文件夹“~/work/docs”？", action: "写入 ~/work/docs" }],
      },
      deliver(name, content, "write"),
      answer(quote ? "报价说明写好了：推荐甲，总价 1382.4 万；备选丙，总价 1408.0 万。金额都标明是含税价。" : "第一稿好了，哪里不合适直接说，我接着改。", "没有写成文件：你拒绝了写入 ~/work/docs。"),
    ];
  }
  return stepsFor(agent, plan.brief);
}

const TENDER_ANSWER = "12 条资格条款里 9 条满足，3 条要处理：\n1. ISO 27001 证书 1 月 5 日到期，早于开标日，附上续证受理回执；\n2. “苏州园区算力中心”缺验收单，向项目经理要；要不到就换成“无锡超算扩容”；\n3. 草稿第 2.3 节写了合作单位，招标文件不接受联合体，要删掉。";

export function tenderFixSteps(file: string | undefined = DRAFT): WorkStep[] {
  return [think("回到同类项目清单，找出没有验收单的那一个。"), ...(file ? [read(file)] : []), deliver("资格要求核对.md", TENDER_REVIEW_V2), answer(TENDER_ANSWER)];
}

export const TENDER_NOTE = "缺验收单的那条没写是哪个项目，也没写找谁要。补上再交。";

/** 主 Agent 看汇报。不合要求就给出意见，让它在原来的任务里重做。 */
export function redoFor(project: Project, task: ProjectTask): { note: string; steps: WorkStep[] } | undefined {
  const { run } = currentTurn(task);
  if (task.agentId === project.leadId || run.denied.length) return undefined;
  if (task.agentId !== "hosted-tender" || task.turns.length !== 1 || !isTender(task)) return undefined;
  const source = project.files.find((file) => file.name === DRAFT) ?? project.files[0];
  return { note: TENDER_NOTE, steps: tenderFixSteps(source?.name ?? "") };
}

const REWORKED = /^按“[\s\S]*?”改(过|好了)[：。]/;

/** 在任务里补充要求之后的过程。没做完的接着做，被拒绝过的从头做、照样再问。 */
export function moreSteps(project: Project, task: ProjectTask, agent: WorkAgent, text: string): WorkStep[] {
  const { run } = currentTurn(task);
  if (run.status !== "done") {
    const rest = run.steps.slice(stuckOnApproval(run, task.allowed) ? run.shown - 1 : run.shown);
    return [{ ...think(`先按补充的要求调整：${text}`), id: "more" }, ...rest.filter((step) => step.kind !== "thinking")];
  }
  if (run.denied.length) return stepsForTask(project, task, agent);
  const [file] = taskFiles(task, "");
  const before = (runText(run) ?? "").replace(REWORKED, "").trim();
  if (task.idle || !file) return [think(`接着前面的内容做：${text}`), answer(task.idle ? `接着前面的内容做完了：${titleFrom(text, 24)}。` : `按“${text}”改好了。${before}`)];
  return [think(`按要求改：${text}`), deliver(file.name, `${file.content ?? ""}\n修改说明：${text}\n`), answer(`按“${text}”改好了。${before}`)];
}

export interface Outcome {
  /** 在主对话里说的结论，一两句 */
  text: string;
  memory?: string;
  /** 要你定的事，几个任务一起汇总时用 */
  decide?: string;
  suggestions?: Suggestion[];
}

const firstLine = (text: string) => (text.split("\n").find(Boolean) ?? "").replace(/[：:]$/, "。");

/** 任务汇报上来以后，主 Agent 怎么跟你说、记下什么、建议什么。 */
export function outcomeOf(project: Project, task: ProjectTask, agents: WorkAgent[]): Outcome {
  const turn = currentTurn(task);
  const full = runText(turn.run) ?? "";
  if (turn.run.denied.length) return { text: firstLine(full), decide: `“${task.title}”没有做完，要不要重新做。` };
  if (task.origin === "moved") return { text: firstLine(full) };
  const before = task.turns[task.turns.length - 2]?.run;
  if (turn.kind === "more" && before?.status === "done" && !before.denied.length) return { text: `按“${turn.run.prompt}”改好了。` };
  if (task.title === TITLE.intro) {
    const suggestions = firstSuggestions(project, agents);
    return { text: `${firstLine(full)}可以先做这几件：`, suggestions };
  }
  if (task.title === TITLE.checklist) return { text: firstLine(full), decide: "补 2 份资料：范围和要求的原文，以前做过的类似成果。" };
  const { next: suggestions } = task;
  if (isTender(task)) {
    return {
      text: "12 条资格条款里 9 条满足，3 条要处理。",
      memory: "资格条款还差 3 条：ISO 27001 续证受理回执、“苏州园区算力中心”的验收单、删掉草稿第 2.3 节的合作单位。",
      decide: "向项目经理要“苏州园区算力中心”的验收单；要不到就换成“无锡超算扩容”。",
      suggestions,
    };
  }
  if (task.agentId === "a2a-supplier") {
    return {
      text: "三家都回了报价，只有甲和丙赶得上 1 月底到货。16 台含税总价甲 1382.4 万，丙 1408.0 万。",
      memory: "16 台 GPU 服务器含税单价和交期：甲 86.4 万、35 天；乙 82.9 万、50 天；丙 88.0 万、28 天。",
      decide: "服务器选甲还是选丙：甲便宜 25.6 万，丙早 7 天到货。",
      suggestions,
    };
  }
  if (task.turns.some(({ run }) => run.steps.some((step) => step.kind === "event" && step.id === "edit" && step.category === "edit")) && task.agentId !== "local-doc-writer") {
    return { text: "130 条测试全部通过，改了 src/utils/date.ts 一个文件，还没有提交。", memory: "日期统一按北京时间显示，处理函数在 src/utils/date.ts。", decide: "看一下 date.ts 的改动，没问题就提交。", suggestions };
  }
  return { text: firstLine(full), suggestions };
}

/** 同时开的几个任务都有结果后的汇总。只说要你定的，结论前面已经说过。 */
export function summaryOf(project: Project, tasks: ProjectTask[], agents: WorkAgent[]) {
  const decisions = tasks.flatMap((task) => outcomeOf(project, task, agents).decide ?? []);
  const head = `${tasks.length} 个任务都有结果了，`;
  return decisions.length ? `${head}要你定的有 ${decisions.length} 件：\n${decisions.map((text, index) => `${index + 1}. ${text}`).join("\n")}` : `${head}没有要你定的事。`;
}
