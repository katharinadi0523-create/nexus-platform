"use client";

import { useState } from "react";
import { Flame, Network, Share2, Star } from "lucide-react";
import {
  formatEnterpriseMetric,
  getAgentAvatarInitial,
  getAgentAvatarSrc,
  type EnterpriseAgent,
} from "@/lib/mock/my-claw/agents";
import { cn } from "@/lib/utils";

export interface AgentCardProps {
  agent: EnterpriseAgent;
  favorite: boolean;
  summoned: boolean;
  selected: boolean;
  onToggleFavorite: (agentId: string) => void;
  onSummon: (agentId: string) => void;
}

export function AgentCard({
  agent,
  favorite,
  summoned,
  selected,
  onToggleFavorite,
  onSummon,
}: AgentCardProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const avatarSrc = getAgentAvatarSrc(agent.id);
  const showAvatarImage = Boolean(avatarSrc) && failedSrc !== avatarSrc;

  const actionLabel = selected ? "当前智能体" : summoned ? "切换" : "调用";
  const isPersistentAction = selected || summoned;

  return (
    <article
      className={cn(
        "group relative flex min-h-[212px] flex-col overflow-hidden rounded-xl border border-slate-200 bg-white p-5 transition-all duration-200",
        "hover:border-slate-300/80 hover:shadow-[0_8px_24px_rgba(15,23,42,0.08)]"
      )}
    >
      <div className="flex min-w-0 items-center gap-3.5">
        {showAvatarImage ? (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img
            src={avatarSrc}
            alt={agent.name}
            onError={() => setFailedSrc(avatarSrc ?? null)}
            className="h-12 w-12 shrink-0 rounded-[10px] border border-blue-100/80 bg-[#eef4ff] object-cover"
          />
        ) : (
          <div className="grid h-12 w-12 shrink-0 place-items-center rounded-[10px] bg-[#eef4ff] text-base font-semibold text-[#2773ff]">
            {getAgentAvatarInitial(agent.name)}
          </div>
        )}
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-[16px] font-semibold leading-6 text-slate-900">
            {agent.name}
          </h3>
          <div className="mt-1 flex min-w-0 items-center gap-2 text-[12px] leading-4 text-slate-400">
            <span className="truncate">@{agent.author || "平台"}</span>
            <span aria-hidden="true" className="h-3 w-px shrink-0 bg-slate-200" />
            <span className="shrink-0">{agent.publishedAt} 更新</span>
          </div>
        </div>
      </div>

      <p className="mt-3.5 line-clamp-2 min-h-[44px] text-[14px] leading-[22px] text-slate-500">
        {agent.description}
      </p>

      {agent.tags.length > 0 || agent.ontologySceneName ? (
        <div className="mt-3 flex min-h-6 flex-wrap items-center gap-1.5">
          {agent.ontologySceneName ? (
            <span
              className="inline-flex items-center gap-1 rounded bg-[#fff4ec] px-2 py-0.5 text-[11px] font-medium text-[#c2410c]"
              title={agent.ontologySceneDescription}
            >
              <Network className="h-3 w-3" />
              本体 · {agent.ontologySceneName}
            </span>
          ) : null}
          {agent.tags.map((tag) => (
            <span
              key={tag}
              className="rounded bg-[#f3f4f6] px-2 py-0.5 text-[11px] font-medium text-slate-500"
            >
              {tag}
            </span>
          ))}
        </div>
      ) : (
        <div className="mt-3 min-h-6" />
      )}

      <div className="mt-auto flex items-center justify-between gap-3 pt-4">
        <div className="flex items-center gap-4 text-[12px] text-slate-500">
          <button
            type="button"
            onClick={() => onToggleFavorite(agent.id)}
            aria-label={favorite ? "取消收藏" : "收藏"}
            aria-pressed={favorite}
            title={favorite ? "取消收藏" : "收藏"}
            className={cn(
              "-ml-1 inline-flex items-center gap-1 rounded px-1 py-0.5 transition-colors",
              favorite
                ? "text-[#f59e0b]"
                : "text-slate-500 hover:text-[#f59e0b]"
            )}
          >
            <Star
              className="h-4 w-4"
              fill={favorite ? "currentColor" : "none"}
              strokeWidth={1.6}
            />
            <span className="tabular-nums text-slate-600">
              {formatEnterpriseMetric(agent.favoriteCount)}
            </span>
          </button>

          <span className="inline-flex items-center gap-1 text-slate-500" title="使用量">
            <Flame className="h-4 w-4" strokeWidth={1.6} />
            <span className="tabular-nums text-slate-600">
              {formatEnterpriseMetric(agent.usageCount)}
            </span>
          </span>

          <span
            className="inline-flex items-center text-slate-500"
            title={`分享 ${formatEnterpriseMetric(agent.shareCount)}`}
          >
            <Share2 className="h-4 w-4" strokeWidth={1.6} />
          </span>
        </div>

        <button
          type="button"
          aria-pressed={selected}
          onClick={() => onSummon(agent.id)}
          className={cn(
            "inline-flex h-8 min-w-[68px] shrink-0 items-center justify-center rounded-md px-3.5 text-[13px] font-medium transition-all duration-150",
            selected
              ? "bg-[#e8f0fb] text-[#2773ff] shadow-[0_0_0_1px_rgba(39,115,255,0.24)]"
              : "bg-[#2773ff] text-white hover:bg-[#1f63e6]",
            isPersistentAction
              ? "opacity-100"
              : "pointer-events-none opacity-0 group-hover:pointer-events-auto group-hover:opacity-100 group-focus-within:pointer-events-auto group-focus-within:opacity-100"
          )}
        >
          {actionLabel}
        </button>
      </div>
    </article>
  );
}
