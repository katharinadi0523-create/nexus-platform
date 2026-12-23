"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { MultiAgentDetailWorkbench } from "@/components/agent/multi-agent-detail-workbench";
import {
  getMultiAgentBlankCreateDetail,
  getMultiAgentCreateDetail,
} from "@/lib/mock/multi-agent-create";
import { getPublishedMultiAgentById } from "@/lib/published-multi-agents";
import { getAgent } from "@/lib/agentos/agent-store";
import type { ClawDetailData } from "@/lib/mock/claw-hub-next";

function buildMultiAgentDetail(id: string | null): ClawDetailData {
  // 新建：空白初始态（无子智能体、主智能体提示词为空）
  if (!id) {
    const blank = getMultiAgentBlankCreateDetail();
    return {
      ...blank,
      overview: {
        ...blank.overview,
        id: `multi-agent-${Date.now()}`,
        name: "未命名多智能体",
        publishStatus: "未发布",
        securityLevel: "公开",
        approvalStatus: "none",
      },
    };
  }

  // 在「新建 Agent」里建的从空白开始，内置示例保留科研模板中的子智能体与配置
  const record = getAgent(id);
  const created = record?.description !== undefined;
  const base = created ? getMultiAgentBlankCreateDetail() : getMultiAgentCreateDetail();
  const published = getPublishedMultiAgentById(id);
  if (published) {
    return {
      ...base,
      overview: {
        ...base.overview,
        id: published.id,
        name: published.name,
        summary: published.desc,
        publishStatus: published.status,
        securityLevel: published.securityLevel,
        approvalStatus: published.approvalStatus ?? "none",
      },
    };
  }

  return {
    ...base,
    overview: {
      ...base.overview,
      id,
      ...(created && {
        name: record.name,
        summary: record.description,
        publishStatus: record.publish === "published" ? "已发布" : "未发布",
        securityLevel: record.securityLevel ?? "公开",
        approvalStatus: record.publish === "pending" ? "publish" : "none",
      }),
    },
  };
}

function MultiAgentCreatePageContent() {
  const searchParams = useSearchParams();
  const agentId = searchParams.get("id");
  const [detail, setDetail] = useState<ClawDetailData | null>(null);

  useEffect(() => {
    setDetail(buildMultiAgentDetail(agentId));
  }, [agentId]);

  const workbenchKey = useMemo(
    () => detail?.overview.id ?? agentId ?? "multi-agent-new",
    [agentId, detail?.overview.id]
  );

  if (!detail) {
    return (
      <div className="flex h-full min-h-[240px] items-center justify-center text-sm text-slate-400">
        加载中…
      </div>
    );
  }

  return <MultiAgentDetailWorkbench key={workbenchKey} detail={detail} />;
}

/**
 * 多智能体创建 / 配置页
 * - 新建：/multi-agent/create
 * - 从列表进入已发布项：/multi-agent/create?id=xxx
 */
export default function MultiAgentCreatePage() {
  return (
    <Suspense
      fallback={
        <div className="flex h-full min-h-[240px] items-center justify-center text-sm text-slate-400">
          加载中…
        </div>
      }
    >
      <MultiAgentCreatePageContent />
    </Suspense>
  );
}
