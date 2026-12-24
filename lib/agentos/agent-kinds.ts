/** Agent 的类别和框架。以后支持新的类别或框架，只在这里加一条。 */

export type AgentKind = "claw" | "team" | "multi" | "workflow" | "hosted" | "local-cli" | "a2a" | "api" | "legacy";

export interface AgentFramework {
  key: string;
  label: string;
  available: boolean;
}

export interface AgentKindMeta {
  label: string;
  /** create：在平台里新建；connect：把别处的 Agent 纳管进来；legacy：不再新建 */
  entry: "create" | "connect" | "legacy";
  description: string;
  available: boolean;
  /** 类型徽标的颜色 */
  color: "blue" | "indigo" | "green" | "purple" | "teal" | "pink" | "amber" | "gray" | "orange";
  frameworks?: AgentFramework[];
}

export const AGENT_KINDS: Record<AgentKind, AgentKindMeta> = {
  claw: {
    label: "Claw",
    color: "blue",
    entry: "create",
    description: "平台自研的智能体，配置好就能用",
    available: true,
  },
  team: {
    label: "Team Agent",
    color: "orange",
    entry: "create",
    description: "默认的主智能体牵头，按分工把任务派给其他智能体，适合长期推进的事",
    available: true,
  },
  multi: {
    label: "多智能体",
    color: "indigo",
    entry: "create",
    description: "一个主智能体带几个子智能体，分工完成",
    available: true,
  },
  workflow: {
    label: "工作流智能体",
    color: "green",
    entry: "create",
    description: "步骤提前排好，每次照着走",
    available: true,
  },
  hosted: {
    label: "托管智能体",
    color: "purple",
    entry: "create",
    description: "选一个现成的智能体框架，由平台运行",
    available: true,
    frameworks: [{ key: "dsh", label: "DSH", available: true }],
  },
  "local-cli": {
    label: "本地 CLI 智能体",
    color: "teal",
    entry: "connect",
    description: "运行在个人电脑或服务器上的命令行智能体",
    available: true,
    frameworks: [
      { key: "dsh", label: "DSH", available: true },
      { key: "claude-code", label: "Claude Code", available: false },
      { key: "codex", label: "Codex", available: false },
      { key: "opencode", label: "OpenCode", available: false },
    ],
  },
  a2a: {
    label: "A2A 智能体",
    color: "pink",
    entry: "connect",
    description: "支持 A2A 协议的智能体，通过 Agent Card 地址接入",
    available: true,
  },
  api: {
    label: "API 智能体",
    color: "amber",
    entry: "connect",
    description: "只提供 HTTP 接口的智能体，通过适配插件接入",
    available: true,
  },
  legacy: {
    label: "旧版智能体",
    color: "gray",
    entry: "legacy",
    description: "自主规划智能体，可以继续使用，不再新建",
    available: false,
  },
};

/** 智能体从哪里来：平台上做的，还是从外部纳管进来的。 */
export type AgentSource = "platform" | "connected";

export const AGENT_SOURCE_META: Record<AgentSource, { label: string; description: string }> = {
  platform: { label: "平台", description: "平台智能体，在平台上创建和运行" },
  connected: { label: "纳管", description: "纳管智能体，在平台外运行，接入后使用" },
};

export const agentSource = (kind: AgentKind): AgentSource => (AGENT_KINDS[kind].entry === "connect" ? "connected" : "platform");

export function frameworkLabel(kind: AgentKind, framework?: string) {
  if (!framework) return undefined;
  return AGENT_KINDS[kind].frameworks?.find((item) => item.key === framework)?.label;
}

/** Team Agent 和托管智能体的配置页。 */
export const agentConfigHref = (id: string) => `/agents/${id}/config`;

/** 在使用端用 Team Agent 新建项目。 */
export const projectFromTeamHref = (id: string) => `/claw-client?tab=project-new&team=${encodeURIComponent(id)}`;
