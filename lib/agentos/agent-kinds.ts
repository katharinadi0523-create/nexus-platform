/** Agent 的类别和框架。以后支持新的类别或框架，只在这里加一条。 */

export type AgentKind = "claw" | "hosted" | "custom" | "local-cli" | "a2a" | "api" | "legacy";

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
  color: "blue" | "purple" | "teal" | "pink" | "amber" | "gray";
  frameworks?: AgentFramework[];
}

export const AGENT_KINDS: Record<AgentKind, AgentKindMeta> = {
  claw: {
    label: "Claw",
    color: "blue",
    entry: "create",
    description: "平台自研的 Agent，配置好就能用",
    available: true,
    frameworks: [{ key: "multi", label: "多智能体", available: true }],
  },
  hosted: {
    label: "托管 Agent",
    color: "purple",
    entry: "create",
    description: "选一个现成的 Agent 框架，由平台运行",
    available: true,
    frameworks: [{ key: "dsh", label: "DSH", available: true }],
  },
  custom: {
    label: "自定义代码",
    color: "gray",
    entry: "create",
    description: "上传自己写好的 Agent 程序，由平台运行",
    available: false,
  },
  "local-cli": {
    label: "本地 CLI Agent",
    color: "teal",
    entry: "connect",
    description: "运行在个人电脑或服务器上的命令行 Agent",
    available: true,
    frameworks: [
      { key: "dsh", label: "DSH", available: true },
      { key: "claude-code", label: "Claude Code", available: false },
      { key: "codex", label: "Codex", available: false },
      { key: "opencode", label: "OpenCode", available: false },
    ],
  },
  a2a: {
    label: "A2A Agent",
    color: "pink",
    entry: "connect",
    description: "支持 A2A 协议的 Agent，通过 Agent Card 地址接入",
    available: true,
  },
  api: {
    label: "API Agent",
    color: "amber",
    entry: "connect",
    description: "只提供 HTTP 接口的 Agent，通过适配插件接入",
    available: true,
  },
  legacy: {
    label: "旧版智能体",
    color: "gray",
    entry: "legacy",
    description: "自主规划和工作流智能体，可以继续使用，不再新建",
    available: false,
  },
};

export function frameworkLabel(kind: AgentKind, framework?: string) {
  if (!framework) return undefined;
  return AGENT_KINDS[kind].frameworks?.find((item) => item.key === framework)?.label;
}
