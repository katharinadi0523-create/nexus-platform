"use client";

import type { ReactNode } from "react";
import { useRouter } from "next/navigation";
import { Button, Divider, Tabs, Typography } from "@arco-design/web-react";
import { IconLeft } from "@arco-design/web-react/icon";
import { cn } from "@/lib/utils";

export interface PageTab {
  key: string;
  title: string;
}

/** 平台页头：标题在左，操作在右，可带页签。子页面传 backHref 显示返回。 */
export function PageHeader({
  title,
  status,
  backHref,
  extra,
  tabs,
  activeTab,
  onTabChange,
}: {
  title: ReactNode;
  /** 标题右侧的状态点 */
  status?: ReactNode;
  backHref?: string;
  extra?: ReactNode;
  tabs?: PageTab[];
  activeTab?: string;
  onTabChange?: (key: string) => void;
}) {
  const router = useRouter();

  return (
    <div className="service-detail-page shrink-0 bg-[color:var(--color-bg-2)]">
      <div className={cn(tabs ? "page-header-with-tabs" : "p-6")}>
        <div className="flex min-h-8 min-w-0 items-center justify-between gap-4">
          <div className="flex min-w-0 items-center gap-4">
            {backHref ? (
              <Button
                type="secondary"
                shape="square"
                icon={<IconLeft />}
                aria-label="返回"
                onClick={() => router.push(backHref)}
              />
            ) : null}
            <Typography.Title
              heading={5}
              className="min-w-0 truncate"
              style={{ margin: 0, fontSize: 20, lineHeight: "30px", fontWeight: 600, color: "var(--color-text-1)" }}
            >
              {title}
            </Typography.Title>
            {status ? <span className="shrink-0">{status}</span> : null}
          </div>
          {extra ? <div className="flex shrink-0 items-center gap-2">{extra}</div> : null}
        </div>
        {tabs ? (
          <Tabs
            type="line"
            activeTab={activeTab}
            onChange={onTabChange}
            className="service-detail-page-header-tabs data-source-manage-header-tabs"
            style={{ marginTop: 16 }}
          >
            {tabs.map((tab) => (
              <Tabs.TabPane key={tab.key} title={tab.title} />
            ))}
          </Tabs>
        ) : null}
      </div>
      <Divider style={{ margin: 0 }} />
    </div>
  );
}
