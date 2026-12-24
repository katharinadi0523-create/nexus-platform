/** 组织和人员归属在基础管控里维护，这里只放选上架范围要用的示例。 */
export interface Organization {
  id: string;
  name: string;
  parentId?: string;
}

export const ORGANIZATIONS: Organization[] = [
  { id: "cec", name: "中国电子云" },
  { id: "rd", name: "研发中心", parentId: "cec" },
  { id: "rd-agent", name: "智能体平台部", parentId: "rd" },
  { id: "rd-agent-app", name: "应用研发组", parentId: "rd-agent" },
  { id: "rd-agent-runtime", name: "运行框架组", parentId: "rd-agent" },
  { id: "rd-quality", name: "质量保障部", parentId: "rd" },
  { id: "ops", name: "运维中心", parentId: "cec" },
  { id: "ops-duty", name: "值班调度部", parentId: "ops" },
  { id: "ops-infra", name: "基础运维部", parentId: "ops" },
  { id: "delivery", name: "业务交付", parentId: "cec" },
  { id: "delivery-east", name: "华东交付部", parentId: "delivery" },
  { id: "delivery-south", name: "华南交付部", parentId: "delivery" },
  { id: "service", name: "客服中心", parentId: "cec" },
  { id: "office", name: "综合办公室", parentId: "cec" },
  { id: "purchase", name: "采购部", parentId: "cec" },
  { id: "finance", name: "财务部", parentId: "cec" },
];

export interface Membership {
  /** 主组织，每人只有一个 */
  primary: string;
  /** 兼职组织 */
  partTime: string[];
  /** 参加的项目，以及项目所属的组织 */
  projects: { name: string; orgId: string }[];
}

export const MEMBERSHIPS: Record<string, Membership> = {
  邸若楠: {
    primary: "rd-agent",
    partTime: ["ops"],
    projects: [
      { name: "智慧园区项目", orgId: "delivery-east" },
      { name: "电子采购项目", orgId: "purchase" },
    ],
  },
  孙佳怡: { primary: "office", partTime: ["rd-agent"], projects: [] },
  赵士杰: { primary: "finance", partTime: ["purchase"], projects: [{ name: "智慧园区项目", orgId: "delivery-east" }] },
  刘浩然: { primary: "rd-quality", partTime: [], projects: [{ name: "电子采购项目", orgId: "purchase" }] },
  周天野: { primary: "rd-agent-app", partTime: ["rd-quality"], projects: [{ name: "智慧园区项目", orgId: "delivery-east" }] },
  Rowan: { primary: "rd-agent", partTime: ["purchase"], projects: [{ name: "智能客服项目", orgId: "service" }] },
  雷艳艳: { primary: "service", partTime: ["office"], projects: [{ name: "智能客服项目", orgId: "rd-agent-app" }] },
  陈雨桐: { primary: "delivery-south", partTime: [], projects: [{ name: "智慧园区项目", orgId: "delivery-east" }] },
};
