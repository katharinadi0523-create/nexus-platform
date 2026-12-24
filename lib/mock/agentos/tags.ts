"use client";

import { createBrowserStore } from "@/lib/agentos/browser-store";
import { formatDateTime } from "@/lib/agentos/format";

export interface KnowledgeTag {
  id: string;
  name: string;
  values: string[];
  description: string;
  creator: string;
  createdAt: string;
}

export type KnowledgeTagInput = Pick<KnowledgeTag, "name" | "values" | "description">;

const INITIAL: KnowledgeTag[] = [
  { id: "tag-doc-type", name: "文档类型", values: ["制度", "方案", "合同", "会议纪要"], description: "按文档的用途区分", creator: "雷艳艳", createdAt: "2026-12-16 14:14" },
  { id: "tag-department", name: "部门", values: ["技术部", "产品部", "运营部", "市场部"], description: "资料归哪个部门维护", creator: "邸若楠", createdAt: "2026-12-12 11:25" },
  { id: "tag-region", name: "地区", values: ["北京", "上海", "广州", "深圳", "杭州"], description: "项目所在城市", creator: "赵士杰", createdAt: "2026-12-10 15:50" },
  { id: "tag-project-type", name: "项目类型", values: ["数据平台", "智算中心", "门户网站"], description: "", creator: "周天野", createdAt: "2026-12-08 09:15" },
  { id: "tag-customer", name: "客户类型", values: ["政府", "企业", "高校"], description: "按客户性质区分", creator: "赵士杰", createdAt: "2026-12-04 10:30" },
  { id: "tag-version", name: "版本", values: ["现行", "作废"], description: "检索时只查现行版本", creator: "雷艳艳", createdAt: "2026-11-28 16:55" },
];

const store = createBrowserStore("agentos.knowledge-tags.v1", INITIAL);

export const useKnowledgeTags = store.use;

export function addKnowledgeTag(input: KnowledgeTagInput, creator: string) {
  store.set((tags) => [{ ...input, id: `tag-${Date.now().toString(36)}`, creator, createdAt: formatDateTime(Date.now()) }, ...tags]);
}

export function updateKnowledgeTag(id: string, input: KnowledgeTagInput) {
  store.set((tags) => tags.map((tag) => (tag.id === id ? { ...tag, ...input } : tag)));
}

export function removeKnowledgeTag(id: string) {
  store.set((tags) => tags.filter((tag) => tag.id !== id));
}
