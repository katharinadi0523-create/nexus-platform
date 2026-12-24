import { AGENT_KINDS, agentSource, type AgentKind } from "@/lib/agentos/agent-kinds";
import { agentDetails } from "@/lib/mock/agentos/agent-details";
import { agentRecords } from "@/lib/mock/agentos/agents";
import { ENTERPRISE_AGENT_CATALOG } from "@/lib/mock/my-claw/agents";
import { SEED_PUBLISHED_MULTI_AGENTS } from "@/lib/published-multi-agents";
import { MY_CLAW_USER_DISPLAY_NAME } from "@/lib/mock/my-claw/branding";

/** 租户内的一个用户。visible=false 表示不在当前用户可见的组织 / 项目里，只能按账号精确添加。 */
export type TenantUser = {
  id: string;
  name: string;
  account: string;
  email: string;
  org: string;
  projects: string[];
  /** 是否开通了个人 Claw；没开通的人可以进群，只是没有 Claw 随行。 */
  hasClaw: boolean;
  visible: boolean;
};

/** 能拉进群的已发布智能体：平台的 Claw 和多智能体，以及纳管进来的。 */
export type PublishedAgentKind = Extract<AgentKind, "claw" | "multi" | "local-cli" | "a2a" | "api">;

/** 已发布的智能体。在群里不带自己的存储卷，只使用群资料库。 */
export type PublishedAgent = {
  id: string;
  name: string;
  description: string;
  kind: PublishedAgentKind;
  /** 和智能体广场卡片一致的展示字段 */
  tags: string[];
  usageCount?: number;
  favoriteCount?: number;
  author?: string;
  /** YYYY-MM-DD */
  updatedAt?: string;
};

const isConnectedKind = (kind: AgentKind): kind is Exclude<PublishedAgentKind, "claw" | "multi"> => AGENT_KINDS[kind].entry === "connect";

export const CURRENT_USER_ID = "u-me";

export const TENANT_USERS: TenantUser[] = [
  { id: CURRENT_USER_ID, name: MY_CLAW_USER_DISPLAY_NAME, account: "diruonan", email: "diruonan@example.com", org: "总公司/市场部", projects: ["智能客服项目", "年度品牌升级"], hasClaw: true, visible: true },
  { id: "u-leiyanyan", name: "雷艳艳", account: "leiyanyan", email: "leiyanyan@example.com", org: "总公司/市场部", projects: ["年度品牌升级", "渠道拓展计划"], hasClaw: true, visible: true },
  { id: "u-zhaoshijie", name: "赵士杰", account: "zhaoshijie", email: "zhaoshijie@example.com", org: "总公司/市场部", projects: [], hasClaw: true, visible: true },
  { id: "u-zhoutianye", name: "周天野", account: "zhoutianye", email: "zhoutianye@example.com", org: "总公司/市场部", projects: ["智能客服项目", "渠道拓展计划"], hasClaw: false, visible: true },
  { id: "u-rowan", name: "Rowan", account: "rowan", email: "rowan@example.com", org: "总公司/研发中心", projects: ["智能客服项目", "平台架构升级"], hasClaw: true, visible: true },
  { id: "u-liuhaoran", name: "刘浩然", account: "liuhaoran", email: "liuhaoran@example.com", org: "总公司/研发中心", projects: ["平台架构升级"], hasClaw: true, visible: true },
  { id: "u-zhaoyiming", name: "赵一鸣", account: "zhaoyiming", email: "zhaoyiming@example.com", org: "总公司/产品部", projects: ["智能客服项目"], hasClaw: true, visible: true },
  { id: "u-songqi", name: "宋琪", account: "songqi", email: "songqi@example.com", org: "总公司/产品部", projects: ["年度品牌升级"], hasClaw: true, visible: true },
  { id: "u-sunqing", name: "孙晴", account: "sunqing", email: "sunqing@example.com", org: "华东分公司/销售部", projects: [], hasClaw: true, visible: false },
  { id: "u-heming", name: "何鸣", account: "heming", email: "heming@example.com", org: "华南分公司/运营部", projects: [], hasClaw: false, visible: false },
];

/** 当前用户可见的组织，以及每个组织下的工作空间（组织 → 工作空间 级联）。按范围拉人时只能从这里选。 */
export type VisibleOrg = { org: string; projects: string[] };

export const VISIBLE_SCOPES: VisibleOrg[] = [
  { org: "总公司/市场部", projects: ["年度品牌升级", "渠道拓展计划"] },
  { org: "总公司/研发中心", projects: ["智能客服项目", "平台架构升级"] },
  { org: "总公司/产品部", projects: [] },
];

/**
 * 可拉进群的已发布智能体 = 当前用户在智能体广场能看到的已发布智能体。
 * Claw 取智能体广场目录；多智能体取内置的已发布多智能体（未发布的不进）；纳管的取智能体列表里已发布的。
 * 只读内置数据，保证服务端和客户端首屏一致；不改 lib 里共用的数据。
 */
export const PUBLISHED_AGENTS: PublishedAgent[] = [
  ...ENTERPRISE_AGENT_CATALOG.map((item) => ({
    id: item.id,
    name: item.name,
    description: item.description,
    kind: "claw" as const,
    tags: item.tags.filter((tag) => tag !== "多智能体"),
    usageCount: item.usageCount,
    favoriteCount: item.favoriteCount,
    author: item.author,
    updatedAt: item.publishedAt,
  })),
  ...SEED_PUBLISHED_MULTI_AGENTS.filter((item) => item.status === "已发布").map((item) => ({
    id: item.id,
    name: item.name,
    description: item.desc,
    kind: "multi" as const,
    tags: [],
    updatedAt: item.updatedAt.slice(0, 10),
  })),
  ...agentRecords.flatMap<PublishedAgent>((item) =>
    item.publish === "published" && isConnectedKind(item.kind)
      ? [{ id: item.id, name: item.name, description: agentDetails[item.id]?.description ?? "", kind: item.kind, tags: [], author: item.owner, updatedAt: item.updatedAt.slice(0, 10) }]
      : [],
  ),
];

export function getPublishedAgent(id: string) {
  return PUBLISHED_AGENTS.find((agent) => agent.id === id);
}

/** 目录里查不到时按 Claw 处理（兼容旧数据）。 */
export function publishedAgentKind(id?: string): PublishedAgentKind {
  return (id ? getPublishedAgent(id)?.kind : undefined) ?? "claw";
}

export const isConnectedAgent = (id: string) => agentSource(publishedAgentKind(id)) === "connected";

export function getUser(id: string) {
  return TENANT_USERS.find((user) => user.id === id);
}

export function findUserByAccount(keyword: string) {
  const q = keyword.trim().toLowerCase();
  if (!q) return undefined;
  return TENANT_USERS.find((user) => user.account.toLowerCase() === q || user.email.toLowerCase() === q);
}

/** 群可选的默认头像底色；产品口径是只能从默认头像里选，不支持上传。 */
export const GROUP_AVATAR_COLORS = ["#292f42", "#184ff2", "#0cbf92", "#f18619", "#7b61ff", "#e5484d"];

export const GROUP_NAME_MAX = 20;
