import type { WorkAgent } from "@/components/claw-client/work/work-agents";
import { LEAD_CLAW_ID, type WorkRun, type WorkStep } from "@/components/claw-client/work/work-types";

/** 演示用的执行过程：按 Agent 和任务内容给出步骤和结论。 */

const DATE_FIX = `export function formatDate(value: string | Date) {
  const date = typeof value === "string" ? new Date(value) : value;
  return new Intl.DateTimeFormat("zh-CN", { timeZone: "Asia/Shanghai" }).format(date);
}
`;

const TENDER_REVIEW = `# 资格要求核对

| 要求 | 现状 | 处理 |
|---|---|---|
| ISO 27001 证书在有效期内 | 证书 2027-01-05 到期，早于开标日 | 附续证受理回执 |
| 近三年同类项目不少于 3 个 | 有 4 个，其中 1 个没有验收单 | 补验收单，或换成苏州项目 |
| 项目经理持高级证书 | 满足 | — |
| 不接受联合体投标 | 草稿里写了合作单位 | 删除第 2.3 节 |
`;

const SUPPLIER_QUOTES = `供应商,型号,单价（含税，万元）,数量,交期（天）,报价有效期
甲,GS8500,86.4,16,35,2027-01-20
乙,NF5688,82.9,16,50,2027-01-15
丙,R5500,88.0,16,28,2027-01-31
`;

function devSteps(prompt: string): WorkStep[] {
  return [
    { kind: "thinking", id: "t1", seconds: 6, text: `先看项目结构和测试脚本，再动手。要做的是：${prompt}` },
    { kind: "event", id: "read", tool: "read_file", category: "read", name: "读取「package.json」", runningName: "正在读取「package.json」", ok: true, detail: { type: "file", path: "~/work/portal/package.json", content: '{\n  "name": "portal",\n  "scripts": { "test": "vitest run", "build": "next build" }\n}' } },
    {
      kind: "event", id: "install", tool: "execute", category: "run", name: "安装依赖 npm ci", runningName: "正在安装依赖", ok: true,
      detail: { type: "command", command: "npm ci --registry=https://registry.npmjs.org", output: "added 1,284 packages in 21s", exitCode: 0 },
      asks: [
        { category: "command", question: "允许执行安装依赖？", action: "执行 npm ci" },
        { category: "network", question: "允许访问“registry.npmjs.org”？", action: "访问 registry.npmjs.org" },
      ],
    },
    { kind: "event", id: "test", needs: "install", tool: "execute", category: "run", name: "运行测试 npm test", runningName: "正在运行测试", ok: true, detail: { type: "command", command: "npm test", output: "Test Files  1 failed | 41 passed\nTests  2 failed | 128 passed\n\nFAIL src/utils/date.test.ts > 按北京时间显示日期", exitCode: 1 } },
    {
      kind: "event", id: "edit", needs: "install", tool: "edit_file", category: "edit", name: "修改「date.ts」", runningName: "正在修改「date.ts」", ok: true,
      detail: { type: "file", path: "~/work/portal/src/utils/date.ts", content: DATE_FIX },
      asks: [{ category: "file", question: "允许写入文件夹“~/work/portal/src”？", action: "写入 ~/work/portal/src" }],
    },
    { kind: "event", id: "retest", needs: "edit", tool: "execute", category: "run", name: "重新运行测试", runningName: "正在重新运行测试", ok: true, detail: { type: "command", command: "npm test", output: "Test Files  42 passed\nTests  130 passed", exitCode: 0 } },
    { kind: "answer", id: "answer", text: "130 条测试全部通过。\n\n一开始有 2 条失败，都是日期按服务器时区显示造成的。我把 src/utils/date.ts 改成固定用北京时间，只动了这一个文件，还没有提交。", deniedText: "没有做完：你拒绝了其中一步，后面依赖它的步骤我都跳过了，代码没有改动。可以换个方式再派给我，比如“只看代码，不要安装依赖”。" },
  ];
}

function docsSteps(prompt: string): WorkStep[] {
  return [
    { kind: "thinking", id: "t1", seconds: 5, text: `先看文档目录里有什么，再动手。要做的是：${prompt}` },
    { kind: "event", id: "list", tool: "list_dir", category: "list", name: "查看「~/work/docs」", runningName: "正在查看「~/work/docs」", ok: true },
    {
      kind: "event", id: "edit", tool: "edit_file", category: "edit", name: "修改「接口说明.md」", runningName: "正在修改「接口说明.md」", ok: true,
      detail: { type: "file", path: "~/work/docs/接口说明.md", content: "## 导出报表\n\nGET /api/reports/export\n\n| 参数 | 必填 | 说明 |\n|---|---|---|\n| month | 是 | 月份，如 2026-12 |\n" },
      asks: [{ category: "file", question: "允许写入文件夹“~/work/docs”？", action: "写入 ~/work/docs" }],
    },
    { kind: "answer", id: "answer", text: "接口说明.md 补上了导出报表接口的说明，其他文件没有动。", deniedText: "没有改动：你拒绝了写入文件。要改的是接口说明.md，需要时再让我写。" },
  ];
}

function archiveSteps(): WorkStep[] {
  return [
    { kind: "event", id: "list", tool: "list_dir", category: "list", name: "查看「~/archive」", runningName: "正在查看「~/archive」", ok: true },
    { kind: "answer", id: "answer", text: "找到 6 份华东区的历史标书，已按年份和客户整理好目录。" },
  ];
}

function tenderSteps(): WorkStep[] {
  return [
    { kind: "thinking", id: "t1", seconds: 7, text: "先列出招标文件里的资格条款，再逐条对照投标草稿。" },
    { kind: "event", id: "read1", tool: "read_file", category: "read", name: "读取「招标文件.pdf」", runningName: "正在读取「招标文件.pdf」", ok: true },
    { kind: "event", id: "read2", tool: "read_file", category: "read", name: "读取「投标文件草稿.docx」", runningName: "正在读取「投标文件草稿.docx」", ok: true },
    { kind: "event", id: "skill", tool: "skill", category: "skill", name: "使用技能「标书资格核对」", runningName: "正在使用技能「标书资格核对」", ok: true },
    { kind: "delivery", id: "file", tool: "deliver", ok: true, card: { type: "file", title: "资格要求核对.md", format: "md", size: "2 KB", content: TENDER_REVIEW } },
    { kind: "answer", id: "answer", text: "资格条款共 12 条，9 条满足，3 条要处理：\n1. ISO 27001 证书 1 月 5 日到期，早于开标日，需要附续证受理回执；\n2. 有 1 个同类项目缺验收单；\n3. 草稿第 2.3 节写了合作单位，招标文件不接受联合体，要删掉。" },
  ];
}

function supplierSteps(): WorkStep[] {
  return [
    { kind: "event", id: "read", tool: "read_file", category: "read", name: "读取「设备清单.xlsx」", runningName: "正在读取「设备清单.xlsx」", ok: true },
    {
      kind: "event", id: "ask", tool: "request_quote", category: "third_party", name: "向 3 家供应商发出询价", runningName: "正在向供应商询价", ok: true,
      detail: { type: "raw", input: "收件：甲、乙、丙\n内容：GPU 服务器 16 台，含税单价、交期、报价有效期\n附件：设备清单.xlsx", output: "3 家都已收到" },
      asks: [
        { category: "tool", question: "允许向 3 家供应商发出询价？", action: "发出询价" },
        { category: "network", question: "允许访问“agent.supplier.example.com”？", action: "访问 agent.supplier.example.com" },
      ],
    },
    { kind: "event", id: "collect", needs: "ask", tool: "collect_quote", category: "third_party", name: "收到 3 份报价", runningName: "正在等待报价", ok: true },
    { kind: "delivery", id: "file", needs: "ask", tool: "deliver", ok: true, card: { type: "file", title: "服务器报价对比.csv", format: "csv", size: "1 KB", content: SUPPLIER_QUOTES } },
    { kind: "answer", id: "answer", text: "三家都回了报价：乙最便宜，单价 82.9 万，但交期要 50 天；丙最快，28 天，单价 88 万；甲居中，86.4 万、35 天。按 1 月底到货倒推，只有甲和丙来得及。", deniedText: "你拒绝了发出询价，所以没有联系供应商。设备清单已经核对过，数量和型号没有问题，需要时再让我发。" },
  ];
}

function opsSteps(prompt: string): WorkStep[] {
  return [
    { kind: "thinking", id: "t1", seconds: 5, text: `先看当前服务状态，再处理：${prompt}` },
    { kind: "event", id: "status", tool: "execute", category: "run", name: "查看服务状态", runningName: "正在查看服务状态", ok: true, detail: { type: "command", command: "systemctl status portal-test", output: "active (running) since 09:12", exitCode: 0 } },
    {
      kind: "event", id: "deploy", tool: "execute", category: "run", name: "部署测试环境", runningName: "正在部署测试环境", ok: true,
      detail: { type: "command", command: "deploy.sh portal-test --version 1.8.3", output: "healthy, 2/2 instances", exitCode: 0 },
      asks: [{ category: "command", question: "允许执行重启测试环境的服务？", action: "执行 deploy.sh portal-test" }],
    },
    { kind: "answer", id: "answer", text: "测试环境已更新到 1.8.3，两个实例都正常。", deniedText: "你拒绝了重启服务，测试环境还是原来的 1.8.2。" },
  ];
}

function generalSteps(agent: WorkAgent, prompt: string): WorkStep[] {
  return [
    { kind: "thinking", id: "t1", seconds: 5, text: `理解要求：${prompt}` },
    { kind: "event", id: "search", tool: "search", category: "search", name: "查找相关资料", runningName: "正在查找相关资料", ok: true },
    { kind: "answer", id: "answer", text: `已经处理好了：${prompt}\n\n${agent.name} 把要点整理在这条回复里，需要成文的话再告诉我格式。` },
  ];
}

export function stepsFor(agent: WorkAgent, prompt: string): WorkStep[] {
  if (agent.id === "local-archiver") return archiveSteps();
  if (agent.id === "local-doc-writer") return docsSteps(prompt);
  if (agent.id === "hosted-tender") return tenderSteps();
  if (agent.id === "a2a-supplier") return supplierSteps();
  if (agent.id === "cli-deploy" || agent.id === "claw-ops-watch") return opsSteps(prompt);
  if (agent.kind === "local-cli") return devSteps(prompt);
  return generalSteps(agent, prompt);
}

/** 主 Agent 收到一句话后怎么安排：自己答，或拆成任务派出去。 */
const ROUTES: Array<{ pattern: RegExp; prefer: (agent: WorkAgent) => boolean; title: string }> = [
  { pattern: /代码|测试|报错|登录|页面|接口|依赖|构建|修复/, prefer: (agent) => Boolean(agent.onMyDevice) && agent.id !== "local-doc-writer", title: "检查代码并跑测试" },
  { pattern: /标书|招标|投标|资格/, prefer: (agent) => agent.id === "hosted-tender", title: "核对资格要求" },
  { pattern: /报价|询价|供应商|采购/, prefer: (agent) => agent.id === "a2a-supplier", title: "向供应商询价" },
  { pattern: /部署|发布|重启|服务器/, prefer: (agent) => agent.id === "cli-deploy", title: "更新测试环境" },
];

export function leadPlan(lead: WorkAgent, prompt: string, members: WorkAgent[]): Pick<WorkRun, "steps" | "plan"> {
  if (lead.id !== LEAD_CLAW_ID) return { steps: stepsFor(lead, prompt) };
  const matches = ROUTES.flatMap((route) => {
    const agent = route.pattern.test(prompt) ? members.find((member) => route.prefer(member) && member.online) : undefined;
    return agent ? [{ agent, title: route.title }] : [];
  });
  if (!matches.length) {
    return {
      steps: [
        { kind: "thinking", id: "t1", seconds: 5, text: "这件事不用派给别人，直接回答。" },
        { kind: "answer", id: "answer", text: `好的，我来处理：${prompt}\n\n我先按自己的理解做一版，做完发在这里。中间需要你决定的地方会停下来问你。` },
      ],
    };
  }
  return {
    steps: [
      { kind: "thinking", id: "t1", seconds: 5, text: "看看这件事谁做更合适，再分出去。" },
      { kind: "answer", id: "answer", text: matches.length === 1 ? `这件事交给 ${matches[0].agent.name} 来做，做完我把结论告诉你。` : `我分成 ${matches.length} 件事同时做：\n${matches.map((match, index) => `${index + 1}. ${match.title}，交给 ${match.agent.name}`).join("\n")}` },
    ],
    plan: {
      tasks: matches.map((match) => ({ agentId: match.agent.id, title: match.title, prompt })),
      summary: matches.length === 1 ? "" : "几件事都有结果了，结论在上面的任务里。要我合成一份说明的话，告诉我给谁看。",
    },
  };
}

/** 从一段话里取任务名。 */
export function titleFrom(text: string, max = 18) {
  const clean = text.replace(/\s+/g, " ").trim().split(/[。！？\n，,]/)[0] ?? "";
  const title = clean || "新任务";
  return title.length > max ? `${title.slice(0, max)}…` : title;
}
