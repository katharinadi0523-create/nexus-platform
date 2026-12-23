"use client";

import { Button, Tooltip } from "@arco-design/web-react";
import { globalMessage } from "@/components/aiux/patterns/globalMessage";
import {
  isCurrentVersion,
  previousVersion,
  restoreMemoryVersion,
  type MemoryStore,
  type MemoryVersion,
} from "@/lib/mock/agentos/memory-stores";
import { confirmRedactVersion } from "./confirm-actions";
import { DiffView } from "./diff-view";
import { ACTOR_LABEL, actorText, OperationTag } from "./memory-labels";

/** 恢复不了的原因；能恢复时没有返回值。 */
function restoreBlockedReason(store: MemoryStore, version: MemoryVersion) {
  if (store.archivedAt) return "记忆库已归档，不能修改";
  if (isCurrentVersion(store, version)) return "已经是当前内容";
  const pathTaken = store.memories.some((item) => item.path === version.path && item.id !== version.memoryId);
  return pathTaken ? "这个路径已有别的记忆" : undefined;
}

/** 一个版本：谁改的、改了什么，以及恢复和擦除。 */
export function VersionDetail({ store, version }: { store: MemoryStore; version: MemoryVersion }) {
  const previous = previousVersion(store, version);
  const renamedFrom = previous && previous.path !== version.path ? previous.path : undefined;
  const hasContent = version.content !== null;
  const current = isCurrentVersion(store, version);
  const restoreBlocked = restoreBlockedReason(store, version);

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <div className="flex min-w-0 flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 text-[14px] leading-[22px] text-[color:var(--color-text-3)]">
          <div className="flex flex-wrap items-center gap-2">
            <OperationTag operation={version.operation} />
            <span className="text-[color:var(--color-text-1)]">{actorText(version.actor)}</span>
          </div>
          <p className="mt-1">
            {ACTOR_LABEL[version.actor.type]} · {version.createdAt}
          </p>
          {renamedFrom ? <p className="mt-1">原路径：{renamedFrom}</p> : null}
        </div>
        {hasContent ? (
          <div className="flex shrink-0 items-center gap-2">
            <Tooltip content={restoreBlocked} disabled={!restoreBlocked}>
              <Button
                type="secondary"
                disabled={Boolean(restoreBlocked)}
                onClick={() => {
                  restoreMemoryVersion(store.id, version);
                  globalMessage.ok("恢复");
                }}
              >
                恢复这个版本
              </Button>
            </Tooltip>
            <Tooltip content="当前内容不能擦除，请先改掉或删除这条记忆" disabled={!current}>
              <Button type="secondary" status="danger" disabled={current} onClick={() => confirmRedactVersion(store.id, version)}>
                擦除内容
              </Button>
            </Tooltip>
          </div>
        ) : null}
      </div>
      {version.redacted ? (
        <p className="rounded-[4px] bg-[color:var(--color-fill-2)] px-4 py-6 text-center text-[14px] leading-[22px] text-[color:var(--color-text-3)]">
          内容已由 {version.redacted.by} 于 {version.redacted.at} 擦除
        </p>
      ) : (
        <>
          {previous?.redacted ? (
            <p className="text-[14px] leading-[22px] text-[color:var(--color-text-3)]">上一个版本的内容已擦除，下面显示这个版本的全部内容。</p>
          ) : null}
          <DiffView before={previous?.content ?? null} after={version.content} />
        </>
      )}
    </div>
  );
}
