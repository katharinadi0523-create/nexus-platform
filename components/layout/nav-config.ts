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
    key: "plaza",
    title: "广场",
    items: [
      { key: "agent-plaza", label: "Agent 广场", icon: "agent-plaza", href: "/app-marketplace" },
      {
        key: "resource-plaza",
        label: "资源广场",
        icon: "resource-plaza",
        href: "/skills-hub",
        match: ["/skills", "/tool-marketplace"],
      },
    ],
  },
  {
    key: "build",
    title: "构建",
    items: [
      {
        key: "agent",
        label: "Agent",
        icon: "agent",
        href: "/agents",
        match: ["/agent", "/multi-agent", "/claw-hub-next"],
        fullBleed: "all",
      },
      { key: "workflow", label: "工作流", icon: "workflow", href: "/workflow", fullBleed: "all" },
    ],
  },
  {
    key: "resource",
    title: "资源管理",
    items: [
      { key: "skill", label: "技能", icon: "skill", href: "/skills-management" },
      {
        key: "connector",
        label: "连接器",
        icon: "connector",
        href: "/mcp-management",
        match: ["/external-services", "/openapi-management"],
      },
      { key: "knowledge-base", label: "知识库", icon: "knowledge-base", href: "/knowledge-base" },
      { key: "database", label: "数据库连接", icon: "database", href: "/database", fullBleed: "all" },
      { key: "term-bank", label: "术语库", icon: "term-bank", href: "/term-bank", fullBleed: "all" },
      {
        key: "model-connection",
        label: "模型连接",
        icon: "model-connection",
        href: "/model-connections",
        fullBleed: "all",
      },
      { key: "credential", label: "凭证管理", icon: "credential", href: "/credential-vault" },
      {
        key: "resource-gateway",
        label: "资源网关",
        icon: "resource-gateway",
        href: "/resource-gateway",
        fullBleed: "all",
      },
    ],
  },
  {
    key: "observe",
    title: "观测调优",
    items: [
      {
        key: "service-monitoring",
        label: "服务监控",
        icon: "service-monitoring",
        href: "/service-monitoring",
      },
      { key: "trace", label: "Trace", icon: "trace", href: "/trace" },
      {
        key: "agent-evaluation",
        label: "Agent 评测",
        icon: "agent-evaluation",
        href: "/agent-evaluation",
        fullBleed: "all",
      },
    ],
  },
  {
    key: "business",
    title: "业务管理",
    items: [
      { key: "api-key", label: "API Key 管理", icon: "api-key", href: "/api-key" },
      {
        key: "security",
        label: "安全防护",
        icon: "security",
        href: "/security",
        fullBleed: "index",
      },
      { key: "tag", label: "标签管理", icon: "tag", href: "/tag-management" },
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
