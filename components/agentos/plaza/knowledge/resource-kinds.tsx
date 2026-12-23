import type { ReactNode } from "react";
import { IconBook, IconBulb, IconStorage } from "@arco-design/web-react/icon";
import type { KnowledgePlazaItem, KnowledgeResourceType } from "@/lib/mock/agentos/knowledge-plaza";
import { cn } from "@/lib/utils";

interface ResourceKind {
  name: string;
  icon: ReactNode;
  logoClass: string;
  /** 卡片左下角和详情里的规模 */
  size: (item: KnowledgePlazaItem) => string;
}

export const RESOURCE_KINDS: Record<KnowledgeResourceType, ResourceKind> = {
  knowledge: {
    name: "知识库",
    icon: <IconBook />,
    logoClass: "bg-[#e8f0ff] text-[#184ff2]",
    size: (item) => (item.type === "knowledge" ? `${item.documentCount} 个文档` : ""),
  },
  database: {
    name: "数据库",
    icon: <IconStorage />,
    logoClass: "bg-[#dff6f5] text-[#0b7378]",
    size: (item) => (item.type === "database" ? `${item.tables.length} 张表` : ""),
  },
  memory: {
    name: "记忆库",
    icon: <IconBulb />,
    logoClass: "bg-[#f1eaff] text-[#6b3fd4]",
    size: (item) => (item.type === "memory" ? `${item.memories.length} 条记忆` : ""),
  },
};

export function ResourceLogo({ type }: { type: KnowledgeResourceType }) {
  const { icon, logoClass } = RESOURCE_KINDS[type];
  return (
    <span aria-hidden className={cn("flex size-12 shrink-0 items-center justify-center rounded-[6px] [&_svg]:size-6", logoClass)}>
      {icon}
    </span>
  );
}
