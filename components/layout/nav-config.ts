export interface NavItem {
  key: string;
  label: string;
  /** public/icons/nav 下的图标文件名 */
  icon: string;
  href: string;
  /** 除 href 外，还有哪些地址算在这个菜单下（旧地址、子页面） */
  match?: string[];
  /** 页面自带页头和内边距，布局不再加边距。index：只有菜单首页这样，子页面照旧 */
  fullBleed?: "all" | "index";
}

export interface NavGroup {
  key: string;
  title?: string;
  items: NavItem[];
}

export const HOME_PATH = "/overview";

export const navGroups: NavGroup[] = [
  {
    key: "overview",
    items: [
      { key: "overview", label: "首页", icon: "overview", href: HOME_PATH, fullBleed: "all" },
    ],
  },
  {
    key: "assets",
    title: "资产中心",
    items: [
      { key: "agent-plaza", label: "智能体广场", icon: "agent-plaza", href: "/app-marketplace" },
      {
        key: "plugin-plaza",
        label: "插件广场",
        icon: "resource-plaza",
        href: "/skills-hub",
        match: ["/skills", "/tool-marketplace"],
      },
      {
        key: "knowledge-plaza",
        label: "知识广场",
        icon: "knowledge-plaza",
        href: "/knowledge-plaza",
        fullBleed: "all",
      },
    ],
  },
  {
    key: "agent-management",
    title: "智能体管理",
    items: [
      {
        key: "agent",
        label: "智能体",
        icon: "agent",
        href: "/agents",
        match: ["/agent", "/multi-agent", "/claw-hub-next"],
        fullBleed: "all",
      },
      {
        key: "agent-evaluation",
        label: "Agent 评测",
        icon: "agent-evaluation",
        href: "/agent-evaluation",
        fullBleed: "all",
      },
      {
        key: "release-center",
        label: "发布中心",
        icon: "release-center",
        href: "/release-center",
        fullBleed: "all",
      },
    ],
  },
  {
    key: "operations",
    title: "运营分析",
    items: [
      {
        key: "operations-overview",
        label: "运营总览",
        icon: "operations-overview",
        href: "/operations-overview",
        fullBleed: "all",
      },
      {
        key: "cost-analysis",
        label: "成本分析",
        icon: "cost-analysis",
        href: "/cost-analysis",
        fullBleed: "all",
      },
      {
        key: "usage-effect",
        label: "使用与效果",
        icon: "usage-effect",
        href: "/usage-effect",
        fullBleed: "all",
      },
    ],
  },
  {
    key: "runtime",
    title: "执行与运维",
    items: [
      { key: "environment", label: "执行环境", icon: "environment", href: "/environments", fullBleed: "all" },
      { key: "trace", label: "链路追踪", icon: "trace", href: "/trace" },
      { key: "monitoring", label: "监控告警", icon: "monitoring-alert", href: "/monitoring", fullBleed: "all" },
    ],
  },
  {
    key: "resource",
    title: "资源管理",
    items: [
      {
        key: "model",
        label: "模型管理",
        icon: "model-connection",
        href: "/model-connections",
        fullBleed: "all",
      },
      {
        key: "knowledge-base",
        label: "知识库",
        icon: "knowledge-base",
        href: "/knowledge-base",
        match: ["/tag-management"],
      },
      { key: "term-bank", label: "术语库", icon: "term-bank", href: "/term-bank", fullBleed: "all" },
      { key: "database", label: "数据库", icon: "database", href: "/database", fullBleed: "all" },
      { key: "memory", label: "记忆库", icon: "memory", href: "/memory-management", fullBleed: "all" },
      {
        key: "connector",
        label: "连接器",
        icon: "connector",
        href: "/mcp-management",
        match: ["/external-services", "/openapi-management"],
      },
      { key: "skill", label: "技能", icon: "skill", href: "/skills-management" },
      { key: "workflow", label: "工作流", icon: "workflow", href: "/workflow", fullBleed: "all" },
    ],
  },
  {
    key: "system",
    title: "系统管理",
    items: [
      { key: "api-key", label: "API Key 管理", icon: "api-key", href: "/api-key" },
      {
        key: "resource-gateway",
        label: "资源网关",
        icon: "resource-gateway",
        href: "/resource-gateway",
        fullBleed: "all",
      },
      {
        key: "security",
        label: "安全策略",
        icon: "security",
        href: "/security",
        match: ["/credential-vault"],
        fullBleed: "index",
      },
      { key: "approvals", label: "准入与审批", icon: "approvals", href: "/approvals", fullBleed: "all" },
      { key: "audit", label: "审计管理", icon: "audit", href: "/audit-logs", fullBleed: "all" },
      { key: "quota", label: "资源配额", icon: "quota", href: "/quotas", fullBleed: "all" },
    ],
  },
];

function underPath(pathname: string, base: string) {
  return pathname === base || pathname.startsWith(`${base}/`);
}

/** 当前地址属于哪个菜单；不在任何菜单下时返回 undefined。 */
export function findNavItem(pathname: string): { group: NavGroup; item: NavItem } | undefined {
  for (const group of navGroups) {
    for (const item of group.items) {
      if ([item.href, ...(item.match ?? [])].some((base) => underPath(pathname, base))) {
        return { group, item };
      }
    }
  }
  return undefined;
}

/** 菜单首页沿用旧布局、但自己占满内容区的子页面 */
const FULL_BLEED_PAGES = ["/skills-management/from-api", "/mcp-management/from-api"];

export function isFullBleed(pathname: string) {
  if (FULL_BLEED_PAGES.includes(pathname)) return true;
  const item = findNavItem(pathname)?.item;
  return item?.fullBleed === "all" || (item?.fullBleed === "index" && pathname === item.href);
}
