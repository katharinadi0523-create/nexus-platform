import { agentTypeLabel } from "@/components/agentos/shared/agent-fields";
import { projectFromTeamHref, type AgentKind } from "@/lib/agentos/agent-kinds";
import type { PlazaAgent } from "@/lib/mock/agentos/plaza";
import type { ShelvedMultiAgentItem } from "@/lib/published-multi-agents";

/** 广场里的一张卡片。Agent 页发布的、上架的多智能体和应用样板都先转成它。 */
export interface AgentPlazaItem {
  key: string;
  name: string;
  publisher: string;
  updatedAt?: string;
  description: string;
  tags: string[];
  source: "template" | "organization";
  /** 应用样板没有类别，只在“全部类型”里出现 */
  kind?: AgentKind;
  /** 运行位置 */
  location?: string;
  offline?: boolean;
  stats?: { uses: string; favorites: string };
  favorited?: boolean;
  badge?: "NEW" | "HOT";
  image?: string;
  href: string;
  newTab?: boolean;
}

export type AgentPlazaTab = "all" | "templates" | "organization" | "favorites";

export const AGENT_PLAZA_TABS: { value: AgentPlazaTab; label: string }[] = [
  { value: "all", label: "全部" },
  { value: "templates", label: "应用样板" },
  { value: "organization", label: "我的组织" },
  { value: "favorites", label: "我的收藏" },
];

export const ALL_CATEGORIES = "全部分类";
const OTHER_CATEGORY = "其他";
const NAMED_CATEGORIES = ["营销创作", "学习教育", "企业服务", "效率工具", "智能制造"];
export const AGENT_PLAZA_CATEGORIES = [ALL_CATEGORIES, ...NAMED_CATEGORIES, OTHER_CATEGORY];

export type AgentPlazaSort = "latest" | "uses" | "favorites";

export const AGENT_PLAZA_SORTS: { value: AgentPlazaSort; label: string }[] = [
  { value: "latest", label: "最新发布" },
  { value: "uses", label: "最热" },
  { value: "favorites", label: "最多收藏" },
];

/** 广场顶部的推荐位，筛选后也会出现在结果里。 */
export const WORKBENCH_ITEM: AgentPlazaItem = {
  key: "agent-workbench",
  name: "个人Agent工作台",
  publisher: "AppForge",
  description: "一个人带一组 Agent 干活。在对话里交代，在项目里推进，需要你决定的地方会停下来问你。",
  tags: ["效率工具", "智能体开发"],
  source: "template",
  stats: { uses: "2.1k", favorites: "156" },
  badge: "NEW",
  href: "/claw-client",
  newTab: true,
};

export const TEMPLATE_ITEMS: AgentPlazaItem[] = [
  {
    key: "app-qa",
    name: "智能问数",
    publisher: "AppForge",
    description:
      "底座可适配多行业的在线客服问答场景,帮助企业快速构建产品智能客服体系,显著提升用户体验,提升客户满意度。",
    tags: ["效率工具", "开发工具", "集成中，敬请期待"],
    source: "template",
    stats: { uses: "4.5k", favorites: "234" },
    badge: "NEW",
    image: "/icons/智能问数.png",
    href: "/agent/qa-agent",
  },
  {
    key: "app-intelligence-quick",
    name: "情报快判",
    publisher: "vifusion&AppForge&MDP（联合出品）",
    description:
      "基于多源情报融合的快速研判系统，支持实时监控、目标识别、威胁评估等功能，为决策提供及时准确的情报支持。",
    tags: ["数据分析", "国防军工", "本体·数字孪生"],
    source: "template",
    stats: { uses: "5.2k", favorites: "312" },
    badge: "HOT",
    href: "https://lms1668009622-arch.github.io/GF_LMS/",
    newTab: true,
  },
  {
    key: "app-intelligence-fusion",
    name: "情报融合研判智能体",
    publisher: "AppForge",
    description: "整合多源情报数据，通过AI分析进行深度研判，生成综合情报报告，支持态势感知和决策辅助。",
    tags: ["数据分析", "国防军工"],
    source: "template",
    stats: { uses: "4.1k", favorites: "267" },
    badge: "NEW",
    href: "/agent/intelligence-agent",
  },
  {
    key: "app-4",
    name: "智能问诊智能体",
    publisher: "AppForge",
    description: "模拟三甲医院预问诊流程，根据患者主诉生成结构化病历与挂号建议。",
    tags: ["医疗健康"],
    source: "template",
    stats: { uses: "5.1k", favorites: "312" },
    href: "/app-marketplace/4",
  },
  {
    key: "app-5",
    name: "态势感知智能体",
    publisher: "AppForge",
    description: "接入MDP平台多维数据，结合本体图谱与推理规则，实现对特定区域或目标的实时态势感知与意图快判。",
    tags: ["数据分析", "国防军工"],
    source: "template",
    stats: { uses: "6.3k", favorites: "445" },
    href: "/app-marketplace/5",
  },
  {
    key: "app-6",
    name: "企业信息查询",
    publisher: "AppForge",
    description: "聚合工商、司法、舆情等多维数据，一键生成企业尽职调查报告。",
    tags: ["商业查询"],
    source: "template",
    stats: { uses: "4.7k", favorites: "278" },
    href: "/app-marketplace/6",
  },
  {
    key: "app-7",
    name: "司法笔录智能体",
    publisher: "AppForge",
    description: "实时语音转写并自动提取案件关键要素，生成符合法律规范的询问笔录。",
    tags: ["政务司法"],
    source: "template",
    stats: { uses: "3.9k", favorites: "201" },
    href: "/app-marketplace/7",
  },
  {
    key: "app-8",
    name: "高德地图插件",
    publisher: "AppForge官方",
    description: "集成多能力，精准导航、智能推荐，出行超便捷。",
    tags: ["效率工具"],
    source: "template",
    stats: { uses: "8.2k", favorites: "567" },
    href: "/app-marketplace/8",
  },
  {
    key: "app-9",
    name: "合同审查助手",
    publisher: "中国电子云",
    description: "针对合同管理的核心环节，提供从文档解析到风险评估的一体化服务。",
    tags: ["法务"],
    source: "template",
    stats: { uses: "4.1k", favorites: "234" },
    favorited: true,
    href: "/app-marketplace/9",
  },
  {
    key: "app-10",
    name: "代码审计专家",
    publisher: "AppForge",
    description: "自动扫描代码漏洞，提供修复建议，支持主流编程语言。",
    tags: ["开发工具"],
    source: "template",
    stats: { uses: "7.5k", favorites: "489" },
    href: "/app-marketplace/10",
  },
  {
    key: "app-11",
    name: "HR招聘助手",
    publisher: "AppForge",
    description: "自动筛选简历，生成面试提纲，根据JD匹配度进行打分。",
    tags: ["人力资源"],
    source: "template",
    stats: { uses: "5.8k", favorites: "356" },
    href: "/app-marketplace/11",
  },
];

/** Agent 页发布的 Agent，在使用端打开。 */
export function agentToItem(agent: PlazaAgent): AgentPlazaItem {
  return {
    key: `agent-${agent.id}`,
    name: agent.name,
    publisher: agent.owner,
    updatedAt: agent.updatedAt,
    description: agent.description,
    tags: [agentTypeLabel(agent)],
    source: "organization",
    kind: agent.kind,
    location: agent.location,
    offline: agent.offline,
    href: agent.kind === "team" ? projectFromTeamHref(agent.id) : "/claw-client",
    newTab: true,
  };
}

/** 上架的多智能体，进入专用使用页。 */
export function shelvedToItem(item: ShelvedMultiAgentItem): AgentPlazaItem {
  return {
    key: `multi-agent-${item.id}`,
    name: item.name,
    publisher: item.author,
    updatedAt: item.shelvedAt,
    description: item.description,
    tags: item.agentTypes.length > 0 ? item.agentTypes : ["多智能体"],
    source: "organization",
    kind: "multi",
    href: `/app-marketplace/multi-agent/${item.id}`,
  };
}

export interface AgentPlazaFilter {
  tab: AgentPlazaTab;
  kind: "all" | AgentKind;
  category: string;
  keyword: string;
}

function inTab(item: AgentPlazaItem, tab: AgentPlazaTab) {
  if (tab === "templates") return item.source === "template";
  if (tab === "organization") return item.source === "organization";
  if (tab === "favorites") return Boolean(item.favorited);
  return true;
}

function inCategory(item: AgentPlazaItem, category: string) {
  if (category === ALL_CATEGORIES) return true;
  if (category === OTHER_CATEGORY) return !item.tags.some((tag) => NAMED_CATEGORIES.includes(tag));
  return item.tags.includes(category);
}

export function filterItems(items: AgentPlazaItem[], { tab, kind, category, keyword }: AgentPlazaFilter) {
  const query = keyword.trim().toLowerCase();
  return items.filter(
    (item) =>
      inTab(item, tab) &&
      (kind === "all" || item.kind === kind) &&
      inCategory(item, category) &&
      (!query || `${item.name} ${item.publisher} ${item.description}`.toLowerCase().includes(query))
  );
}

/** “5.1k” → 5100，没有数据的排在最后 */
function toCount(value?: string) {
  if (!value) return -1;
  return parseFloat(value) * (value.endsWith("k") ? 1000 : 1);
}

export function sortItems(items: AgentPlazaItem[], sort: AgentPlazaSort) {
  return [...items].sort((a, b) =>
    sort === "latest"
      ? (b.updatedAt ?? "").localeCompare(a.updatedAt ?? "")
      : toCount(b.stats?.[sort]) - toCount(a.stats?.[sort])
  );
}
