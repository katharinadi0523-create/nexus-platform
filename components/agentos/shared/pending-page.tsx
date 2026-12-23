"use client";

import { usePathname } from "next/navigation";
import { Typography } from "@arco-design/web-react";
import { PageHeader } from "@/components/agentos/shared/page-header";
import { findNavItem } from "@/components/layout/nav-config";

/** 菜单已有、页面还没搭的占位。 */
export function PendingPage() {
  const found = findNavItem(usePathname());
  if (!found) return null;

  return (
    <div className="flex h-full min-h-0 flex-col bg-[color:var(--color-bg-2)]">
      <PageHeader title={found.item.label} />
      <div className="flex flex-col gap-2 p-6">
        <Typography.Text type="secondary">
          {[found.group.title, found.item.label].filter(Boolean).join(" / ")}
        </Typography.Text>
        <Typography.Text type="secondary">该页面还未搭建</Typography.Text>
      </div>
    </div>
  );
}
