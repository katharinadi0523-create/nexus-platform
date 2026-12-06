import { getEnterpriseAgentOptions } from "@/lib/mock/my-claw/agents";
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

export type PublishedClaw = {
  id: string;
  name: string;
  description: string;
  org: string;
};

export const CURRENT_USER_ID = "u-me";

export const TENANT_USERS: TenantUser[] = [
  { id: CURRENT_USER_ID, name: MY_CLAW_USER_DISPLAY_NAME, account: "diruonan", email: "diruonan@example.com", org: "总公司/市场部", projects: ["智能客服项目", "年度品牌升级"], hasClaw: true, visible: true },
  { id: "u-linzhou", name: "林舟", account: "linzhou", email: "linzhou@example.com", org: "总公司/市场部", projects: ["年度品牌升级"], hasClaw: true, visible: true },
  { id: "u-zhouhe", name: "周禾", account: "zhouhe", email: "zhouhe@example.com", org: "总公司/市场部", projects: [], hasClaw: true, visible: true },
  { id: "u-wangyue", name: "王悦", account: "wangyue", email: "wangyue@example.com", org: "总公司/市场部", projects: ["智能客服项目"], hasClaw: false, visible: true },
  { id: "u-chenlan", name: "陈岚", account: "chenlan", email: "chenlan@example.com", org: "总公司/研发中心", projects: ["智能客服项目"], hasClaw: true, visible: true },
  { id: "u-xuyan", name: "许言", account: "xuyan", email: "xuyan@example.com", org: "总公司/研发中心", projects: [], hasClaw: true, visible: true },
  { id: "u-zhaoyiming", name: "赵一鸣", account: "zhaoyiming", email: "zhaoyiming@example.com", org: "总公司/产品部", projects: ["智能客服项目"], hasClaw: true, visible: true },
  { id: "u-songqi", name: "宋琪", account: "songqi", email: "songqi@example.com", org: "总公司/产品部", projects: ["年度品牌升级"], hasClaw: true, visible: true },
  { id: "u-sunqing", name: "孙晴", account: "sunqing", email: "sunqing@example.com", org: "华东分公司/销售部", projects: [], hasClaw: true, visible: false },
  { id: "u-heming", name: "何鸣", account: "heming", email: "heming@example.com", org: "华南分公司/运营部", projects: [], hasClaw: false, visible: false },
];

/** 当前用户可见的组织和项目，按组织 / 按项目拉人时只能从这里选。 */
export const VISIBLE_ORGS = ["总公司/市场部", "总公司/研发中心"];
export const VISIBLE_PROJECTS = ["智能客服项目", "年度品牌升级"];

const PUBLISHED_PICK = ["PRD写手", "市场洞察", "内容创作专家", "产品规划专家", "UI设计师", "测开工程师", "资深架构师", "战略咨询顾问"];

export const PUBLISHED_CLAWS: PublishedClaw[] = (() => {
  const options = getEnterpriseAgentOptions();
  const picked = PUBLISHED_PICK.map((name) => options.find((item) => item.name === name)).filter(
    (item): item is { id: string; name: string; description: string } => Boolean(item),
  );
  const list = picked.length >= 4 ? picked : options.slice(0, 8);
  return list.map((item, index) => ({
    id: item.id,
    name: item.name,
    description: item.description,
    org: index % 3 === 2 ? "总公司/研发中心" : "总公司/市场部",
  }));
})();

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
