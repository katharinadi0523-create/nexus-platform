"use client";

import Image from "next/image";
import { Box, ExternalLink, Pencil, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { OntologyAbilitySummary, OntologySceneIcon, OntologyStatGrid } from "@/components/ontology/ontology-binding-dialog";
import {
  getSceneById,
  maskKey,
  ONTOLOGY_KEY_GUIDE_URL,
  ONTOLOGY_PLATFORM_NAME,
  type OntologyBinding,
  type OntologyBindingScope,
} from "@/lib/mock/ontology-binding";

export interface OntologyBindingPanelProps {
  binding: OntologyBinding | null;
  scope: OntologyBindingScope;
  onBind: () => void;
  onEdit: () => void;
  onUnbind: () => void;
}

export function OntologyBindingPanel({ binding, scope, onBind, onEdit, onUnbind }: OntologyBindingPanelProps) {
  if (!binding) {
    return (
      <div className="relative flex min-h-[248px] flex-col items-center justify-center overflow-hidden rounded-[12px] border border-[#ebeef5] bg-[#fafbff] px-6 py-12 text-center">
        <Image
          src="/claw-client/ontology-empty-banner.png"
          alt=""
          fill
          className="pointer-events-none object-cover opacity-90"
          priority
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(255,255,255,0.88)_0%,rgba(255,255,255,0.55)_60%,rgba(255,255,255,0.25)_100%)]"
        />
        <a
          href={ONTOLOGY_KEY_GUIDE_URL}
          onClick={(event) => event.preventDefault()}
          className="absolute right-5 top-4 z-10 inline-flex items-center gap-1 text-[12px] text-[#646c85] transition-colors hover:text-[#184ff2]"
        >
          查看使用文档
          <ExternalLink className="h-3.5 w-3.5" />
        </a>
        <div className="relative z-10 flex max-w-[480px] flex-col items-center">
          <div className="flex items-center gap-2 text-[16px] font-semibold text-[#0f131f]">
            <Box className="h-4 w-4 text-[#0f131f]" strokeWidth={2} />
            <span>绑定本体</span>
          </div>
          <p className="mt-2 text-[12px] leading-5 text-[#646c85]">
            {scope === "personal"
              ? `通过 API Key 连接「${ONTOLOGY_PLATFORM_NAME}」，并选择工作空间内的一个场景库进行绑定`
              : `通过 API Key 连接「${ONTOLOGY_PLATFORM_NAME}」，并选择工作空间内的一个场景库进行绑定（发布后使用者无需自配）`}
          </p>
          <Button
            size="sm"
            className="mt-5 h-8 rounded-[4px] bg-[#184ff2] px-5 text-[13px] font-medium text-white hover:bg-[#1442cc]"
            onClick={onBind}
          >
            开始绑定
          </Button>
        </div>
      </div>
    );
  }

  const scene = getSceneById(binding.sceneId);
  const tone = scene?.tone ?? "blue";

  return (
    <div className="rounded-[12px] border border-[#ebeef5] bg-white p-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex min-w-0 flex-1 items-start gap-3.5">
          {binding.sceneId === "scene-1004" || binding.sceneName.includes("供应") ? (
            <Image
              src="/claw-client/ontology-scene-supply.png"
              alt={binding.sceneName}
              width={48}
              height={48}
              className="h-12 w-12 shrink-0 rounded-[10px] object-cover"
            />
          ) : (
            <OntologySceneIcon scene={{ id: binding.sceneId, tone }} size="lg" />
          )}
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-baseline gap-2.5">
              <span className="text-[16px] font-semibold leading-6 text-[#0f131f]">{binding.sceneName}</span>
              <span className="text-[12px] text-[#9ca3b8]">
                {binding.sceneUpdatedBy} 更新于 {binding.sceneUpdatedAt}
              </span>
            </div>
            <p className="mt-1 truncate text-[13px] leading-5 text-[#646c85]">
              {scene?.description || "已通过 API Key 绑定至当前 Claw 的本体场景库。"}
            </p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-3">
          <button
            type="button"
            onClick={onEdit}
            className="inline-flex items-center gap-1.5 rounded-[6px] px-2 py-1 text-[13px] text-[#292f42] transition-colors hover:bg-[#f5f7fc] hover:text-[#184ff2]"
          >
            <Pencil className="h-3.5 w-3.5" />
            编辑
          </button>
          <button
            type="button"
            onClick={onUnbind}
            className="inline-flex items-center gap-1.5 rounded-[6px] px-2 py-1 text-[13px] text-[#292f42] transition-colors hover:bg-[#fff5f5] hover:text-[#e52e2d]"
          >
            <Trash2 className="h-3.5 w-3.5" />
            删除
          </button>
        </div>
      </div>

      <div className="mt-5">
        <OntologyStatGrid counts={binding.sceneCounts} />
      </div>

      {scene ? (
        <div className="mt-5 space-y-2.5">
          <div className="text-[13px] font-semibold text-[#0f131f]">能力详情</div>
          <OntologyAbilitySummary scene={scene} />
        </div>
      ) : null}

      <div className="mt-5 space-y-2">
        <div className="flex items-center gap-1.5">
          <span className="text-[13px] font-semibold text-[#0f131f]">补充说明</span>
          <button
            type="button"
            onClick={onEdit}
            aria-label="编辑补充说明"
            className="rounded p-0.5 text-[#646c85] transition-colors hover:bg-[#f5f7fc] hover:text-[#184ff2]"
          >
            <Pencil className="h-3.5 w-3.5" />
          </button>
        </div>
        <div className="rounded-[8px] bg-[#f8f9fc] px-4 py-3 text-[13px] leading-6 text-[#4a5169]">
          {binding.sceneDescription ? (
            <p className="whitespace-pre-line">{binding.sceneDescription}</p>
          ) : (
            <span className="text-[#9ca3b8]">无</span>
          )}
        </div>
      </div>

      <dl className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[#ebeef5] pt-4 text-[12px] text-[#9ca3b8]">
        <div className="flex min-w-0 items-center gap-3">
          <dt className="shrink-0">{ONTOLOGY_PLATFORM_NAME}API Key</dt>
          <dd className="truncate font-mono text-[#646c85]">{maskKey(binding.keyTail)}</dd>
        </div>
        <div className="flex items-center gap-3">
          <dt className="shrink-0">绑定时间</dt>
          <dd className="tabular-nums text-[#646c85]">{binding.boundAt}</dd>
        </div>
      </dl>
    </div>
  );
}
