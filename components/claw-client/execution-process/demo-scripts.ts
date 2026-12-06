import { createScheduledTaskDraft, type AutomationTask } from "@/lib/mock/my-claw/automation";
import type { DeliveryCard, EventCategory, EventDetail, RawItem, TurnState } from "./model";

/**
 * 演示会话脚本：每个非 silent 的条目对应一次“下一步”。
 * silent 条目（内部机制、连续浏览器操作）随相邻步骤一起出现。
 */
export interface DemoEntry {
  item: RawItem;
  silent?: boolean;
  /** 演示者看的说明，显示在演示控制条上。 */
  note?: string;
}

export interface DemoTurn {
  user: string;
  attachments?: string[];
  entries: DemoEntry[];
  end: { state: Exclude<TurnState, "running" | "waiting">; at: number; note: string };
}

export interface ProcessDemo {
  id: string;
  title: string;
  preview: string;
  startAtEnd?: boolean;
  turns: DemoTurn[];
}

let seq = 0;
const id = (prefix: string) => `${prefix}-${++seq}`;

export const think = (seconds: number, text: string, at: number, note?: string): DemoEntry => ({
  item: { kind: "thinking", id: id("think"), seconds, text, at },
  note,
});
export const say = (text: string, at: number, note?: string): DemoEntry => ({ item: { kind: "narration", id: id("say"), text, at }, note });
export const ev = (
  tool: string,
  category: EventCategory,
  name: string,
  runningName: string,
  at: number,
  detail?: EventDetail,
  options: { ok?: boolean; note?: string; preview?: { file: string; content: string }; silent?: boolean; id?: string } = {},
): DemoEntry => ({
  item: {
    kind: "event",
    id: options.id ?? id("ev"),
    tool,
    category,
    name,
    runningName,
    ok: options.ok ?? true,
    detail,
    preview: options.preview,
    at,
  },
  note: options.note,
  silent: options.silent,
});
export const cmd = (command: string, output: string, exitCode = 0): EventDetail => ({ type: "command", command, output, exitCode });
export const file = (path: string, content: string): EventDetail => ({ type: "file", path, content });
/** 网页操作：每一步一个 Event，名字写这一步做了什么。 */
export const browser = (tool: string, name: string, runningName: string, input: string, output: string, at: number, options: { note?: string } = {}) =>
  ev(tool, "browser", name, runningName, at, { type: "raw", input, output }, options);
export const deliver = (
  tool: string,
  card: DeliveryCard,
  at: number,
  options: { ok?: boolean; failName?: string; runningName?: string; eventName?: string; category?: EventCategory; detail?: EventDetail; note?: string } = {},
): DemoEntry => ({
  item: { kind: "delivery", id: id("deliver"), tool, ok: options.ok ?? true, card, failName: options.failName, runningName: options.runningName, eventName: options.eventName, category: options.category, detail: options.detail, at },
  note: options.note,
});

/** 定时任务演示：创建出来的任务，点“查看”时在弹窗里打开。 */
const WEEKLY_SALES_TASK: AutomationTask = (() => {
  const draft = createScheduledTaskDraft();
  return {
    ...draft,
    id: "auto-demo-weekly-sales",
    name: "销售周报汇总",
    description: "每周一汇总上周销售数据并生成周报",
    instruction: "汇总上周各区域的销售数据，生成销售周报，发到这个对话。",
    trigger_summary: "每周一 09:00",
    delivery_channel: "AF平台",
    schedule_config: draft.schedule_config && { ...draft.schedule_config, frequency: "weekly", time: "09:00" },
  };
})();

const DASHBOARD_HTML = `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8" />
  <title>经营台账数据看板</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif; background: #f5f7fc; color: #0f131f; padding: 24px; }
    .hdr { display: flex; justify-content: space-between; align-items: baseline; margin-bottom: 20px; }
    .hdr h1 { font-size: 20px; font-weight: 600; }
    .hdr span { font-size: 12px; color: #646c85; }
    .grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; margin-bottom: 20px; }
    .card { background: #fff; border: 1px solid #ebeef5; border-radius: 10px; padding: 14px 16px; }
    .label { font-size: 12px; color: #646c85; margin-bottom: 6px; }
    .val { font-size: 22px; font-weight: 600; color: #0f131f; }
    .sub { font-size: 11px; color: #0cbf92; margin-top: 4px; }
    .panel { background: #fff; border: 1px solid #ebeef5; border-radius: 10px; padding: 16px; }
    .panel h2 { font-size: 14px; font-weight: 600; margin-bottom: 12px; }
    .bar-row { display: flex; align-items: center; gap: 10px; margin-bottom: 10px; font-size: 12px; }
    .bar-name { width: 52px; color: #4a5169; }
    .bar-track { flex: 1; height: 10px; background: #f0f3fa; border-radius: 99px; overflow: hidden; }
    .bar-fill { height: 100%; background: linear-gradient(90deg, #184ff2, #5b8cff); border-radius: 99px; }
    .bar-num { width: 56px; text-align: right; color: #292f42; font-variant-numeric: tabular-nums; }
  </style>
</head>
<body>
  <div class="hdr">
    <h1>经营台账看板 · 2026 Q1-Q3</h1>
    <span>数据截至 2026-10-31 · 214 家门店</span>
  </div>
  <div class="grid">
    <div class="card"><div class="label">累计销售额</div><div class="val">1,826.4 万</div><div class="sub">+14.2% 同比</div></div>
    <div class="card"><div class="label">综合毛利率</div><div class="val">32.6%</div><div class="sub">+1.8 pt</div></div>
    <div class="card"><div class="label">在营门店数</div><div class="val">214 家</div><div class="sub">华东占比 41%</div></div>
    <div class="card"><div class="label">平均客单价</div><div class="val">186.4 元</div><div class="sub">+6.4 元</div></div>
    <div class="card"><div class="label">会员复购率</div><div class="val">41.8%</div><div class="sub">+3.1 pt</div></div>
    <div class="card"><div class="label">库存周转天数</div><div class="val">37 天</div><div class="sub">环比改善 4 天</div></div>
  </div>
  <div class="panel">
    <h2>各区域销售达成情况</h2>
    <div class="bar-row"><span class="bar-name">华东区</span><div class="bar-track"><div class="bar-fill" style="width:92%"></div></div><span class="bar-num">748 万</span></div>
    <div class="bar-row"><span class="bar-name">华南区</span><div class="bar-track"><div class="bar-fill" style="width:76%"></div></div><span class="bar-num">462 万</span></div>
    <div class="bar-row"><span class="bar-name">华北区</span><div class="bar-track"><div class="bar-fill" style="width:62%"></div></div><span class="bar-num">341 万</span></div>
    <div class="bar-row"><span class="bar-name">西南区</span><div class="bar-track"><div class="bar-fill" style="width:48%"></div></div><span class="bar-num">275 万</span></div>
  </div>
</body>
</html>`;

const DASHBOARD_DATA = `export const dashboardData = {
  updatedAt: "2026-10-31",
  kpis: [
    { name: "销售额", value: 18264000, unit: "元" },
    { name: "毛利率", value: 0.326 },
    { name: "门店数", value: 214 },
    { name: "客单价", value: 186.4, unit: "元" },
    { name: "复购率", value: 0.418 },
    { name: "库存周转天数", value: 37 },
  ],
  charts: ["月度销售趋势", "区域销售占比", "门店毛利 Top 10"],
};`;

export const DASHBOARD_DEMO: ProcessDemo = {
  id: "process-demo-dashboard",
  title: "执行过程展示（演示）",
  preview: "表格转网页看板：从开头的思考到交付。",
  turns: [
    {
      user: "把这个台账 Excel 做成一个网页看板",
      attachments: ["台账.xlsx"],
      entries: [
        think(12, "用户要把台账做成网页看板。有现成的“表格转网页看板”技能，先加载技能，按技能流程走：解析表格 → 选模板 → 注入数据 → 验收。", 0, "开头的思考没有 Segment 归属，单独放一行；运行中显示“正在思考”"),
        { item: { kind: "hidden", id: id("hidden"), tool: "ListAvailableSkills", detail: { type: "raw", output: "table-data-prep-html, docx, xlsx, pptx …" } }, silent: true },
        ev("LoadSkillContent", "skill", "使用技能「表格转网页看板」", "正在加载技能「表格转网页看板」", 12, { type: "raw", input: "skill_id: table-data-prep-html", output: "# 表格转网页看板\n1. 解析表格并生成数据画像\n2. 按画像选择模板\n3. 注入数据并验收" }, { note: "技能加载是普通 Event。Segment 里只有它一个时，Segment Header 直接写它的名字" }),
        say("我来按照技能说明的流程操作，先解析表格，再根据数据画像选择模板制作看板。", 14, "Narration 原样显示，并在这里切一刀"),
        ev("start_sandbox", "env", "运行环境已就绪", "正在准备运行环境", 15, { type: "raw", input: "action: start_and_wake", output: "sandbox ready · /workspace" }, { note: "准备运行环境：平台动作，单独一行，不计入 Segment Header" }),
        ev("execute", "run", "运行 read_table.py", "正在运行 read_table.py", 17, cmd("python3 read_table.py 台账.xlsx", "Traceback (most recent call last):\n  File \"read_table.py\", line 3, in <module>\n    import openpyxl\nModuleNotFoundError: No module named 'openpyxl'", 1), { ok: false, note: "这一步失败：只在这一步打 ✕，Segment Header 不变色、不挂标签；模型看到错误后自己处理" }),
        think(9, "缺少读表组件 openpyxl，先安装再重跑。", 18),
        ev("start_execute", "run", "在后台启动：安装所需组件", "正在启动「安装所需组件」", 27, cmd("pip install openpyxl -q", "execution_id: exec_01 · status: running"), { note: "耗时长的命令在后台启动，启动本身是一行" }),
        ev("check_execute", "progress", "查看「安装所需组件」进度：运行中", "正在查看运行进度", 29, { type: "raw", input: "execution_id: exec_01 · cursor: 0", output: "status: running\nCollecting openpyxl" }, { note: "查进度单独成行，每查一次一行；名字写查的是哪个命令、现在什么状态" }),
        ev("check_execute", "progress", "查看「安装所需组件」进度：已完成", "正在查看运行进度", 31, { type: "raw", input: "execution_id: exec_01 · cursor: 1", output: "status: succeeded\nSuccessfully installed et-xmlfile-1.1.0 openpyxl-3.1.5" }),
        ev("execute", "run", "运行 read_table.py", "正在运行 read_table.py", 33, cmd("python3 read_table.py 台账.xlsx", "共 1,204 行，12 列\n字段：日期、区域、门店、品类、销售额、毛利、客单数……\n时间范围：2026-01-01 至 2026-10-31")),
        ev("ls", "list", "查看「templates」文件夹", "正在查看「templates」文件夹", 39, cmd("ls templates", "tpl_kpi_grid/\ntpl_trend/\ntpl_region_map/")),
        think(21, "数据是“指标 + 时间序列 + 区域”的画像，tpl_kpi_grid 最合适。读一下模板的结构。", 40),
        ev("read_file", "read", "读取「index.html」", "正在读取「index.html」", 61, file("templates/tpl_kpi_grid/index.html", "<!doctype html>\n<html lang=\"zh-CN\">\n<head>\n  <meta charset=\"utf-8\" />\n  <title>{{title}}</title>\n  <link rel=\"stylesheet\" href=\"style.css\" />\n</head>\n<body>\n  <section id=\"kpis\"></section>\n  <section id=\"charts\"></section>\n  <script src=\"app.js\"></script>\n</body>\n</html>"), { id: "dash-read-index" }),
        { item: { kind: "hidden", id: id("hidden"), tool: "RestoreToolResult", detail: { type: "raw", input: "tool_call_id: call_0412 · start: 44000", output: "（index.html 余下部分）" } }, silent: true },
        ev("read_file", "read", "读取「app.js」", "正在读取「app.js」", 63, file("templates/tpl_kpi_grid/app.js", "import { dashboardData } from \"./dashboard_data.js\";\nrenderKpis(dashboardData.kpis);\nrenderCharts(dashboardData.charts);"), { note: "上一步结果过长被分段取回（RestoreToolResult），属于不显示的工具，过程区里看不到" }),
        ev("read_file", "read", "读取「style.css」", "正在读取「style.css」", 64, file("templates/tpl_kpi_grid/style.css", ":root { --accent: #2773ff; }\n.kpi { border: 1px solid #e5e7eb; border-radius: 8px; }")),
        think(16, "模板读清楚了：6 个指标卡 + 3 张图表。生成数据配置，再跑构建脚本。", 65),
        say("模板结构已清楚：6 个指标卡和 3 张图表。现在写入数据配置并生成看板。", 81, "上一个 Segment 收起成一行：按类别计数，取前 3 类；思考不计入"),
        ev("write_file", "write", "写入「dashboard_data.js」", "正在写入「dashboard_data.js」", 84, file("output/dashboard_data.js", DASHBOARD_DATA), {
          preview: { file: "dashboard_data.js", content: DASHBOARD_DATA },
          note: "写入类：模型一开始写就出现“正在写入「文件名」”，不显示行数；写入完成前文件名不可点，写完后点文件名直接打开预览",
        }),
        ev("execute", "run", "运行脚本，生成看板网页", "正在运行脚本，生成看板网页", 101, cmd("python3 build_dashboard.py --data output/dashboard_data.js --out output/台账看板.html", "已生成 output/台账看板.html（38 KB）"), { note: "这一步的名字来自模型调用时填写的意图；没有意图时按模板写“运行 build_dashboard.py”" }),
        browser("navigate", "打开「台账看板.html」", "正在打开「台账看板.html」", "url: file:///workspace/output/台账看板.html", "页面已打开：台账看板", 108, { note: "网页操作每一步一个 Event，名字写这一步做了什么；Segment 默认收起，不会刷屏" }),
        browser("snapshot", "读取页面内容", "正在读取页面内容", "", "6 个指标卡、3 张图表均已渲染", 110),
        browser("click", "点击「区域销售占比」", "正在点击「区域销售占比」", "selector: ref=e12（区域销售占比）", "已切换到“区域销售占比”", 111),
        deliver("CreateArtifact", { type: "file", title: "台账看板.html", meta: "38 KB" }, 112, {
          ok: false,
          failName: "准备文件「台账看板.html」",
          detail: { type: "raw", input: "path: output/台账看板.html", output: "upload failed: connection reset" },
          note: "交付工具运行中，在 Segment 里显示“正在准备文件”；这次失败了，留下作为一个 Event 打 ✕",
        }),
        deliver("CreateArtifact", { type: "file", title: "台账看板.html", format: "HTML", meta: "38 KB", size: "38 KB", content: DASHBOARD_HTML }, 114, { note: "模型重新调用后成功，文件卡片放进 Delivery，不在过程区出现" }),
        { item: { kind: "answer", id: id("answer"), text: "看板已生成，包含 6 个指标卡和 3 张图表，数据截至 10 月 31 日。", at: 116 } },
      ],
      end: { state: "done", at: 116, note: "完成后整体收成状态行“已完成 · 用时”；点开看过程" },
    },
  ],
};

export const CLARIFY_STOP_DEMO: ProcessDemo = {
  id: "process-demo-clarify-stop",
  title: "确认卡片与停止（演示）",
  preview: "澄清卡片切段、计时暂停，用户中途停止。",
  turns: [
    {
      user: "把 Q3 销售复盘整理成一页纸，发给项目组",
      entries: [
        think(6, "一页纸的读者不确定，口径会不一样。先问清楚给谁看。", 0),
        say("我先确认一下这份一页纸给谁看，再开始整理。", 6),
        {
          item: {
            kind: "clarify",
            id: "clarify-audience",
            question: "这份一页纸主要给谁看？",
            options: [
              { value: "team", label: "项目组内部同步" },
              { value: "leader", label: "给管理层汇报" },
              { value: "client", label: "对外给客户" },
            ],
            at: 8,
          },
          note: "澄清卡片切段；状态行“等待你确认”。第一次点选项时计时停住，点“确认”后继续计时",
        },
        say("好，按项目组内部同步的口径整理，重点放在各区域的问题和下季度动作。", 8),
        ev("SearchConversationHistory", "history", "回顾之前的对话：「Q3 一页纸」，没有找到相关内容", "正在回顾之前的对话", 10, { type: "search", query: "Q3 一页纸", results: [] }, { note: "空结果算成功，照常打 ✓" }),
        ev("SearchConversationHistory", "history", "回顾之前的对话：「Q3 销售复盘」，找到 3 条", "正在回顾之前的对话", 11, { type: "search", query: "Q3 销售复盘", results: ["10-12 Q3 销售复盘会议纪要", "10-15 华东区异常波动说明", "10-20 下季度目标拆解"] }),
        ev("read_file", "read", "读取「Q3销售数据.xlsx」", "正在读取「Q3销售数据.xlsx」", 14, file("Q3销售数据.xlsx", "Sheet1：区域 / 目标 / 实际 / 完成率（共 6 个区域）")),
        ev("execute", "run", "运行脚本，汇总各区域指标", "正在运行脚本，汇总各区域指标", 18, cmd("python3 summarize.py Q3销售数据.xlsx", "华东 112%｜华南 96%｜华北 88%｜西南 103%｜西北 79%｜东北 91%")),
        think(5, "华北和西北没达标，一页纸里要单独写原因。", 24, "模型在思考时，用户点了停止"),
      ],
      end: { state: "stopped", at: 27, note: "用户点停止：状态行“已停止 · 用时”，已有的过程保留" },
    },
  ],
};

export const AUTOMATION_INTERRUPT_DEMO: ProcessDemo = {
  id: "process-demo-automation-interrupt",
  title: "定时任务与中断（演示）",
  preview: "设置类交付的结果卡；运行中被系统中断。",
  turns: [
    {
      user: "以后每周一早上 9 点，帮我汇总上周的销售周报",
      entries: [
        think(3, "用户要建一个每周执行的定时任务。", 0, "思考不到 5 秒，不显示"),
        deliver("CreateAutomationTask", { type: "automation", title: "销售周报汇总", meta: "每周一 9:00", task: WEEKLY_SALES_TASK }, 3, { runningName: "正在创建定时任务「销售周报汇总」", eventName: "创建定时任务「销售周报汇总」", category: "automation", detail: { type: "raw", input: "name: 销售周报汇总 · scheduleType: weekly · schedule: [1] 09:00", output: "task_id: at_20261103_01" }, note: "定时任务单独一类：过程区留一行“创建定时任务「…」”，同时在 Delivery 出定时任务卡片，可点“查看”" }),
        { item: { kind: "answer", id: id("answer"), text: "已设置好：每周一 9:00 自动汇总上周销售周报，结果会发到这个对话。", at: 5 } },
      ],
      end: { state: "done", at: 5, note: "定时任务在过程区是一行 Event，结果在 Delivery 是定时任务卡片" },
    },
    {
      user: "先按这个口径把上周的跑一遍",
      entries: [
        think(7, "先读第 44 周的周报，按区域汇总，再到 BI 看板核对一下数字。", 0),
        ev("read_file", "read", "读取「销售周报-第44周.xlsx」", "正在读取「销售周报-第44周.xlsx」", 7, file("销售周报-第44周.xlsx", "门店 214 家；字段：区域 / 门店 / 销售额 / 毛利")),
        ev("start_execute", "run", "在后台启动：按区域汇总", "正在启动「按区域汇总」", 9, cmd("python3 weekly.py 销售周报-第44周.xlsx", "execution_id: exec_02 · status: running")),
        ev("check_execute", "progress", "查看「按区域汇总」进度：运行中", "正在查看运行进度", 11, { type: "raw", input: "execution_id: exec_02 · cursor: 0", output: "status: running\n已处理 2/6 个区域，华东口径缺少线上渠道" }),
        ev("stop_execute", "stop", "停止「按区域汇总」", "正在停止「按区域汇总」", 12, { type: "raw", input: "execution_id: exec_02", output: "status: stopped" }, { note: "模型发现口径不对，主动停掉后台命令：单独一行，不打 ✕" }),
        ev("execute", "run", "运行脚本，按新口径汇总", "正在运行脚本，按新口径汇总", 13, cmd("python3 weekly.py 销售周报-第44周.xlsx --include-online", "6 个区域汇总完成")),
        browser("navigate", "打开 bi.example.com", "正在打开 bi.example.com", "url: https://bi.example.com/sales/weekly", "页面已打开：销售周报看板", 15, { note: "打开网页：名字写域名" }),
        { item: { kind: "interrupt", id: id("interrupt"), message: "当前响应已中断：模型服务响应超时。", at: 41 }, note: "系统中断（模型服务出错、超时）：状态行“已中断”，下方沿用现有的中断提示和重试" },
      ],
      end: { state: "interrupted", at: 41, note: "已中断：过程区不自动收起，停在中断时的位置" },
    },
  ],
};

const SCRNA_DAILY_TASK: AutomationTask = (() => {
  const draft = createScheduledTaskDraft();
  return {
    ...draft,
    id: "auto-demo-scrna-daily",
    name: "单细胞RNA测序免疫每日咨询播报",
    description: "每日检索 GEO/PubMed 最新单细胞测序免疫进展，与 PC9 细胞系对照基线比对后推送摘要。",
    instruction: "汇总最新单细胞 RNA 测序免疫治疗文献与耐药基因进展，输出结构化中文播报并发送至当前会话及协作渠道。",
    trigger_summary: "每日 9:00",
    delivery_channel: "飞书",
    schedule_config: draft.schedule_config && { ...draft.schedule_config, frequency: "daily", time: "09:00" },
  };
})();

const SCRNA_PDF_CONTENT = `# 一、核心结论

会，但只是“部分踩刹车”，不是全线关闭。

使用公开数据集 GEO GSE149214（非小细胞肺癌 PC9 细胞系，厄洛替尼靶向药处理 vs 未处理）完成单细胞 RNA 测序分析：质控保留 2,146 个细胞，检测 20,008 个基因，聚成 6 个亚群。药物整体关闭 VEGFA / PLAUR / TGFB1 等迁移侵袭程序，并温和上调 CD74 / B2M 等抗原呈递信号，但 EMT 主开关 SNAI1 / ZEB2 未见显著关闭。

---

# 二、实验设计与质控汇总

- 对照组（Untreated, Day 0/11）：1,078 个细胞，中位检出基因数 3,142
- 给药组（Erlotinib 11d）：1,068 个细胞，中位检出基因数 2,618
- 差异表达阈值：Wilcoxon 检验，padj < 0.05 且 |log2FC| >= 1
- 总体结果：51 个基因显著上调，607 个基因显著下调

---

# 三、关键转移与免疫基因变化

- VEGFA（血管生成）：log2FC = -1.28，padj = 1.2e-14（显著关闭）
- PLAUR（细胞侵袭）：log2FC = -1.31，padj = 4.5e-12（显著关闭）
- TGFB1（EMT 上游驱动）：log2FC = -1.92，padj = 8.1e-19（显著关闭）
- SNAI1 / ZEB2（EMT 核心开关）：padj > 0.25，残留耐药亚群仍维持表达
- CD74 / B2M（MHC-I/II 呈递）：log2FC = +1.14 / +1.08，利于 T 细胞识别

---

# 四、后续验证建议

1. 对第 4 亚群（DTP 耐药残留群）追加 ATAC-seq 或靶向联合抑制验证；
2. 已配置每日 09:00 自动文献与通路进展播报任务。`;

const SCRNA_DEG_CSV = `gene,log2FC,padj,pct_untreated,pct_treated,panel,direction
TGFB1,-1.92,8.1e-19,0.74,0.28,metastasis,down
MMP9,-1.54,2.3e-15,0.62,0.19,metastasis,down
PLAUR,-1.31,4.5e-12,0.68,0.31,metastasis,down
VEGFA,-1.28,1.2e-14,0.81,0.42,metastasis,down
ITGB1,-1.12,6.4e-10,0.79,0.48,adhesion,down
CD74,1.14,3.1e-11,0.34,0.69,immune,up
B2M,1.08,9.8e-10,0.51,0.83,immune,up
HLA-DRA,1.21,5.2e-12,0.22,0.56,immune,up
SNAI1,-0.14,0.41,0.44,0.39,emt_switch,ns
ZEB2,-0.09,0.58,0.38,0.36,emt_switch,ns`;

const SCRNA_METASTASIS_CSV = `gene,pathway,log2FC,padj,drug_effect
VEGFA,Angiogenesis,-1.28,1.2e-14,Closed
PLAUR,ECM_Invasion,-1.31,4.5e-12,Closed
TGFB1,EMT_Trigger,-1.92,8.1e-19,Closed
ITGB1,Cell_Adhesion,-1.12,6.4e-10,Closed
SNAI1,EMT_Core_Switch,-0.14,0.41,Residual
ZEB2,EMT_Core_Switch,-0.09,0.58,Residual`;

const SCRNA_ENRICHMENT_MD = `# 上调通路与免疫基因富集结果（enrichment_up）

> 样本集：GEO GSE149214（PC9 · Erlotinib 11d vs Untreated）· 上调基因共 51 个

## 关键通路富集表

| 通路 ID | 通路名称 | 命中基因 | FDR | 核心趋势 |
| :--- | :--- | :--- | :--- | :--- |
| GO:0019882 | Antigen processing & presentation | \`CD74, B2M, HLA-DRA\` | 1.4e-06 | 抗原呈递增强 |
| GO:0060337 | Type I interferon signaling | \`ISG15, STAT1, IFIT1\` | 3.8e-05 | 干扰素信号温和升高 |
| GO:0006954 | Inflammatory response | \`CXCL10, CCL5\` | 2.1e-04 | 趋化因子招募激活 |

## 小结

- 靶向药在压制迁移/血管生成相关基因的同时，诱导残留肿瘤细胞提高 MHC 分子与干扰素应答分子的转录水平；
- 若后续联合免疫检查点阻断，可重点关注 \`CD74\` 与 \`CXCL10\` 高表达亚群的时间窗。`;

export const ALL_EVENTS_DEMO: ProcessDemo = {
  id: "process-demo-all-events",
  title: "单细胞RNA测序免疫分析（事件全集）",
  preview: "覆盖所有独立抽象的会话事件组件与产物交付。",
  startAtEnd: true,
  turns: [
    {
      user: "帮我完成单细胞 RNA 测序免疫分析（immunotherapy scRNA-seq），分别测「不吃药的肺癌细胞」和「加新药处理的肺癌细胞」里所有基因表达，并设置每日上午 9:00 的咨询播报。",
      attachments: ["PhotoEdit.pdf", "2022.05-项目简介-二氧化...txt"],
      entries: [
        think(12, "用户需要对比处理组与对照组的单细胞转录组差异，并建立每日咨询播报。先检索领域知识库与术语库，加载分析技能，召唤子智能体与本体工具协同完成。", 0),
        say("我会先读取你给的附件，然后调用知识库、技能与分析工具梳理差异表达结果，再为你创建每日播报任务。", 12),
        ev("start_sandbox", "env", "运行环境已就绪", "正在准备运行环境", 14, { type: "raw", input: "sandbox: bio-scRNA-py311", output: "ready · /workspace/scrna" }),
        ev("LoadSkillContent", "skill", "使用技能「单细胞免疫转录组分析」", "正在加载技能「单细胞免疫转录组分析」", 18, { type: "raw", input: "skill: scRNA-immune-diff", output: "已载入 QC → PCA → UMAP → Wilcoxon 差异表达流水线" }),
        ev("QueryKnowledge", "knowledge", "检索知识库「肿瘤免疫与耐药基因图谱」（命中 4 条）", "正在检索知识库", 22, { type: "search", query: "PC9 厄洛替尼 EMT 耐药 VEGFA", results: ["GSE149214 PC9 Drop-seq 对照实验", "VEGFA / PLAUR / TGFB1 迁移通路", "CD74 / B2M 抗原呈递信号"] }),
        ev("LookupTermBank", "term_bank", "查询术语库「单细胞生物信息术语」（3 个词条）", "正在查询术语库", 24, { type: "raw", input: "terms: scRNA-seq, EMT, log2FC", output: "已对齐标准化英文缩写与通路释义" }),
        ev("QueryDatabase", "database", "查询数据库「GEO_Public_Datasets」（GSE149214）", "正在查询数据库", 27, { type: "raw", input: "SELECT * FROM geo_series WHERE accession='GSE149214'", output: "2,146 cells (1,078 untreated / 1,068 treated), 20,008 genes" }),
        ev("read_file", "read", "读取「实验数据.xlsx」等 7 个文件", "正在读取文件", 32, file("实验数据.xlsx", "样本组别：untreated (Day 0 / Day 11), drug-treated (erlotinib 11d)")),
        ev("list_dir", "list", "查看「/workspace/scrna/raw」文件夹", "正在查看文件夹", 35, { type: "raw", input: "ls -la /workspace/scrna/raw", output: "matrix.mtx  barcodes.tsv  features.tsv  meta.csv" }),
        ev("execute", "run", "运行 readtable.py", "正在运行 readtable.py", 42, cmd("python3 readtable.py 实验数据.xlsx", "{\n  \"type\": \"fulltext\",\n  \"query\": \"单细胞RNA测序免疫表达矩阵\",\n  \"cells_retained\": 2146,\n  \"upregulated\": 51,\n  \"downregulated\": 607\n}")),
        ev("write_file", "write", "写入文件「deg_all_genes_annotated.csv」", "正在写入「deg_all_genes_annotated.csv」", 48, file("deg_all_genes_annotated.csv", SCRNA_DEG_CSV), { preview: { file: "deg_all_genes_annotated.csv", content: SCRNA_DEG_CSV } }),
        ev("edit_file", "edit", "修改「report.md」补充 EMT 主开关结论", "正在修改「report.md」", 52, file("report.md", SCRNA_ENRICHMENT_MD), { preview: { file: "report.md", content: SCRNA_ENRICHMENT_MD } }),
        ev("search_web", "search", "搜索「PC9 erlotinib EMT residual cells」", "正在搜索文献", 58, { type: "search", query: "PC9 erlotinib EMT residual cells", results: ["Nature Cancer 2024: Drug-tolerant persister cells in EGFR-mutant NSCLC", "GEO GSE149214: Single-cell profiling of PC9 under erlotinib"] }),
        ev("CallMcpTool", "mcp", "调用 MCP「BioPathway-Enrichment」（GO/KEGG 富集）", "正在调用 MCP", 64, { type: "raw", input: "genes: 607 downregulated", output: "Enriched: EMT, Cell Migration, Endothelial Extravasation (FDR < 0.01)" }),
        ev("CallOpenApi", "openapi", "调用 OpenAPI「NCBI E-utilities」核对基因注释", "正在调用 OpenAPI", 68, { type: "raw", input: "GET /entrez/eutils/esummary.fcgi?db=gene&id=7422", output: "VEGFA [Homo sapiens] confirmed" }),
        ev("RunWorkflow", "workflow", "执行工作流「多面板图表渲染与报告合成」", "正在执行工作流", 74, { type: "raw", input: "workflow: scrna-report-render", output: "已生成 UMAP、火山图、转移面板、免疫面板与 PDF 报告" }),
        ev("OntologyQuery", "ontology_query", "本体检索：对象「靶向药物」→「耐药通路」（3 条）", "正在检索本体", 78, { type: "raw", input: "object: TargetedDrug(erlotinib)", output: "关联耐药通路 3 条，命中 EMT 主开关规则" }),
        ev("OntologyAction", "ontology_action", "执行本体行为「归档实验结论到项目图谱」", "正在执行本体行为", 82, { type: "raw", input: "action: ArchiveFinding(GSE149214)", output: "已写入图谱节点 EXP-2026-1206" }),
        ev("CallSubAgent", "subagent", "执行子智能体「生信统计审校助手」", "正在执行子智能体", 88, { type: "raw", input: "verify p-value correction & cell counts", output: "Wilcoxon + BH 校正无误，总细胞数 2,146 校验通过" }),
        ev("SaveMemory", "memory", "记住偏好：差异表达默认使用 Wilcoxon + padj < 0.05", "正在更新记忆", 92, { type: "raw", output: "已保存至长期记忆" }),
        ev("UpdateTask", "task_update", "更新任务清单：完成差异表达与报告交付（4/4）", "正在更新任务", 95, { type: "raw", output: "4/4 已完成" }),
        deliver("CreateAutomationTask", { type: "automation", title: "单细胞RNA测序免疫每日咨询播报", meta: "自动化任务 · 每日 9:00", task: SCRNA_DAILY_TASK }, 100, { runningName: "正在创建定时任务「单细胞RNA测序免疫每日咨询播报」", eventName: "创建定时任务「单细胞RNA测序免疫每日咨询播报」", category: "automation", detail: { type: "raw", input: "name: 单细胞RNA测序免疫每日咨询播报 · schedule: daily 09:00", output: "task_id: auto-demo-scrna-daily" } }),
        deliver("GenerateSkill", { type: "skill", title: "PPT优化", slug: "ppt-visualize", meta: "技能配置已通过校验" }, 104, { category: "skill" }),
        deliver("DeliverFile", { type: "file", title: "report.pdf", format: "PDF", size: "15MB", content: SCRNA_PDF_CONTENT }, 106),
        deliver("DeliverFile", { type: "file", title: "deg_all_genes_annotated.csv", format: "CSV", size: "2.4MB", content: SCRNA_DEG_CSV }, 107),
        deliver("DeliverFile", { type: "file", title: "metastasis_genes.csv", format: "CSV", size: "420KB", content: SCRNA_METASTASIS_CSV }, 108),
        deliver("DeliverFile", { type: "file", title: "enrichment_up.md", format: "MD", size: "128KB", content: SCRNA_ENRICHMENT_MD }, 109),
        {
          item: {
            kind: "answer",
            id: id("answer"),
            text: "分析完成 — 新药能否阻止肺癌转移？\n\n核心结论：会，但只是“部分踩刹车”，不是全线关闭。\n\n我用公开数据集 GEO GSE149214（非小细胞肺癌 PC9 细胞系，厄洛替尼靶向药处理 vs 未处理）做了完整的单细胞 RNA 测序分析，质控后保留 2,146 个细胞（1,078 未处理 / 1,068 药物处理），检测 20,008 个基因，聚成 6 个亚群。\n\n差异表达（吃药 vs 不吃药，Wilcoxon，padj<0.05 且 |log2FC|≥1）：51 个上调、607 个下调——药物整体压制了转录活性。\n• VEGFA（血管生成）↓ log2FC -1.28\n• PLAUR（侵袭）↓ -1.31\n• TGFB1（EMT 主推手）↓ -1.92\n• ⚠ 但 EMT 主开关 SNAI1/ZEB2 未显著改变——转移程序“踩了刹车没熄火”。\n\n已为你创建每日上午 9:00 的“单细胞RNA测序免疫每日咨询播报”定时任务（点击下方卡片可查看与编辑详情）。",
            at: 112,
          },
        },
      ],
      end: { state: "done", at: 238, note: "展示全部独立可复用会话事件组件、产物文件条与定时任务详情弹窗" },
    },
  ],
};

export const PROCESS_DEMOS: ProcessDemo[] = [ALL_EVENTS_DEMO, DASHBOARD_DEMO, CLARIFY_STOP_DEMO, AUTOMATION_INTERRUPT_DEMO];
