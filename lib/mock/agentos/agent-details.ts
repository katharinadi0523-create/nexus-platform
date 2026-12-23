import { formatDateTime } from "@/lib/agentos/format";
import type { LoggedRun } from "@/lib/agentos/run-log";
import type { AgentRecord } from "@/lib/mock/agentos/agents";

export interface AgentRuntime {
  version: string;
  spec: string;
  idleMinutes: number;
  storage: string;
}

export interface CapabilityCheck {
  name: string;
  supported: boolean;
  note?: string;
}

export interface AgentConnection {
  /** 外部服务的地址；本地 Agent 没有 */
  endpoint?: string;
  protocol: string;
  /** 接入凭证或调用凭证的名称 */
  credential: string;
  lastSeen: string;
  /** 以下三项写在本机配置文件里，平台只读 */
  nodeName?: string;
  workspaces?: string[];
  confirmPolicy?: string;
  bridgeVersion?: string;
  checks: CapabilityCheck[];
}

export interface AgentDetail {
  description: string;
  model?: string;
  prompt?: string;
  skills: string[];
  connectors: string[];
  credentials: string[];
  runtime?: AgentRuntime;
  connection?: AgentConnection;
  /** 把它设为成员的 Claw */
  memberOf: string[];
}

const LOCAL_CHECKS: CapabilityCheck[] = [
  { name: "接收任务", supported: true },
  { name: "返回执行过程", supported: true },
  { name: "远程审批", supported: true },
  { name: "中途停止", supported: true },
];

export const agentDetails: Record<string, AgentDetail> = {
  "hosted-tender": {
    description: "对照招标文件逐条检查标书，列出缺项、错项和不合规的地方。",
    model: "DeepSeek V3",
    prompt:
      "你负责审查投标文件。\n1. 先读招标文件，列出资格要求、评分项和废标条款。\n2. 逐条核对标书，给出结论和出处页码。\n3. 只指出问题，不修改原文件。",
    skills: ["标书合规检查", "文档解析"],
    connectors: ["企业资质查询"],
    credentials: ["企业资质查询凭证"],
    runtime: { version: "0.9.2", spec: "2 核 4 GB", idleMinutes: 30, storage: "20 GB" },
    memberOf: ["claw-office-assist"],
  },
  "hosted-test": {
    description: "根据改动范围挑选用例，跑回归测试并整理失败原因。",
    model: "DeepSeek V3",
    prompt: "你负责回归测试。先看代码改动范围，再挑选相关用例执行，最后汇总失败用例和可能原因。",
    skills: ["测试用例生成", "代码仓库检索"],
    connectors: [],
    credentials: ["GitHub 空间只读代码库"],
    runtime: { version: "0.9.2", spec: "4 核 8 GB", idleMinutes: 30, storage: "40 GB" },
    memberOf: ["claw-research-pm"],
  },
  "cli-code": {
    description: "在本人电脑上读代码、改代码、跑测试。",
    skills: [],
    connectors: [],
    credentials: [],
    connection: {
      protocol: "本机主动连接",
      credential: "周天野的电脑",
      lastSeen: "2026-12-23 07:52",
      nodeName: "zhoutianye-macbook",
      workspaces: ["~/work/nexus", "~/work/portal"],
      confirmPolicy: "写操作前询问",
      bridgeVersion: "1.2.0",
      checks: LOCAL_CHECKS,
    },
    memberOf: ["claw-research-pm"],
  },
  "cli-deploy": {
    description: "在构建服务器上打包、部署测试环境、查看日志。",
    skills: [],
    connectors: [],
    credentials: [],
    connection: {
      protocol: "本机主动连接",
      credential: "构建服务器",
      lastSeen: "2026-12-23 09:58",
      nodeName: "build-server-02",
      workspaces: ["/srv/deploy"],
      confirmPolicy: "全部询问",
      bridgeVersion: "1.2.0",
      checks: LOCAL_CHECKS,
    },
    memberOf: ["claw-ops-watch"],
  },
  "a2a-supplier": {
    description: "向供应商系统发起询价，汇总报价和交期。",
    skills: [],
    connectors: [],
    credentials: ["供应商平台凭证"],
    connection: {
      endpoint: "https://agent.supplier.example.com/.well-known/agent-card.json",
      protocol: "A2A 1.0",
      credential: "供应商平台凭证",
      lastSeen: "2026-12-23 09:41",
      checks: [
        { name: "发送任务", supported: true },
        { name: "流式返回", supported: true },
        { name: "多轮对话", supported: true },
        { name: "中途停止", supported: false, note: "对方没有实现，停止后只是不再接收结果" },
      ],
    },
    memberOf: [],
  },
  "api-ticket": {
    description: "给工单打分类和优先级标签。",
    skills: [],
    connectors: [],
    credentials: ["工单系统凭证"],
    connection: {
      endpoint: "https://ticket.example.com/v1/classify",
      protocol: "OpenAI 兼容接口",
      credential: "工单系统凭证",
      lastSeen: "2026-12-23 09:55",
      checks: [
        { name: "发送任务", supported: true },
        { name: "流式返回", supported: false, note: "结果一次性返回" },
        { name: "多轮对话", supported: false, note: "每次都是新的请求" },
        { name: "中途停止", supported: false },
      ],
    },
    memberOf: ["claw-ops-watch"],
  },
};

export type RunStatus = "success" | "failed" | "running" | "rejected";

export const RUN_STATUS_LABEL: Record<RunStatus, string> = {
  success: "完成",
  failed: "失败",
  running: "进行中",
  rejected: "已拒绝",
};

export interface AgentRun {
  id: string;
  topic: string;
  source: string;
  user: string;
  status: RunStatus;
  duration: string;
  tokens?: number;
  startedAt: string;
}

const RUN_TOPICS: Record<string, string[]> = {
  "hosted-tender": ["省厅数据平台标书资格审查", "评分项逐条核对", "近三年同类业绩核对", "废标条款检查", "报价文件格式检查"],
  "hosted-test": ["登录模块回归测试", "群聊邀请流程回归", "接口兼容性检查", "知识库检索回归"],
  "cli-code": ["修复演示环境启动失败", "整理接口文档", "升级依赖并跑测试", "排查内存占用"],
  "cli-deploy": ["部署测试环境", "回滚到上一个版本", "清理旧镜像", "查看网关日志"],
  "a2a-supplier": ["服务器询价", "交换机询价", "存储扩容询价"],
  "api-ticket": ["网络故障工单分类", "账号申请工单分类", "批量工单分类"],
};

const RUN_SOURCES = ["项目", "对话", "群聊", "自动化", "API"];
const RUN_USERS = ["邸若楠", "雷艳艳", "周天野", "赵士杰", "Rowan"];
const RUN_TIMES = ["2026-12-23 09:41", "2026-12-23 08:20", "2026-12-22 17:35", "2026-12-22 11:08", "2026-12-21 16:52", "2026-12-20 14:17", "2026-12-19 10:33", "2026-12-18 09:26"];

function formatDuration(seconds: number) {
  return seconds >= 60 ? `${Math.floor(seconds / 60)} 分 ${seconds % 60} 秒` : `${seconds} 秒`;
}

/** 使用端刚跑完的任务，排在示例记录前面。 */
export function toAgentRun(run: LoggedRun): AgentRun {
  return {
    id: run.id,
    topic: run.input,
    source: run.source,
    user: run.user,
    status: "success",
    duration: formatDuration(run.seconds),
    tokens: run.inputTokens + run.outputTokens,
    startedAt: formatDateTime(run.finishedAt - run.seconds * 1000),
  };
}

export function getAgentRuns(agent: AgentRecord): AgentRun[] {
  const topics = RUN_TOPICS[agent.id];
  if (!topics) return [];
  const offset = agent.id.length;
  return RUN_TIMES.map((startedAt, index) => {
    const status: RunStatus = index === 3 ? "failed" : index === 5 && agent.kind === "local-cli" ? "rejected" : "success";
    const seconds = 38 + ((offset * 17 + index * 53) % 420);
    return {
      id: `${agent.id}-run-${index + 1}`,
      topic: topics[index % topics.length],
      source: RUN_SOURCES[(offset + index) % RUN_SOURCES.length],
      user: agent.kind === "local-cli" ? agent.owner : RUN_USERS[(offset + index) % RUN_USERS.length],
      status,
      duration: formatDuration(seconds),
      tokens: agent.kind === "a2a" || agent.kind === "api" ? undefined : 9_000 + ((offset * 1_931 + index * 7_717) % 46_000),
      startedAt,
    };
  });
}
