"use client";

import { useMemo, useState } from "react";
import { Button, Modal, Radio } from "@arco-design/web-react";
import { IconPlus } from "@arco-design/web-react/icon";
import { PageLevelEmpty } from "@/components/aiux/components/PageLevelEmpty";
import { SearchBox } from "@/components/aiux/components/SearchBox";
import {
  applyMemoryChanges,
  memoryVersions,
  type MemoryItem,
  type MemoryStore,
} from "@/lib/mock/agentos/memory-stores";
import { confirmAction } from "./confirm-actions";
import { MemoryEditor } from "./memory-editor";
import { MemoryTree } from "./memory-tree";
import { VersionHistory } from "./version-history";

type Mode = "content" | "versions" | "edit" | "create";

/** 左边按目录找记忆，右边看内容、版本，或直接编辑。 */
export function MemoriesTab({ store }: { store: MemoryStore }) {
  const archived = Boolean(store.archivedAt);
  const [keyword, setKeyword] = useState("");
  const [selectedPath, setSelectedPath] = useState("");
  const [mode, setMode] = useState<Mode>("content");
  const [dirty, setDirty] = useState(false);

  const visible = useMemo(() => {
    const query = keyword.trim().toLowerCase();
    if (!query) return store.memories;
    return store.memories.filter((memory) => `${memory.path} ${memory.content}`.toLowerCase().includes(query));
  }, [store.memories, keyword]);

  const selected: MemoryItem | undefined =
    store.memories.find((memory) => memory.path === selectedPath) ??
    store.memories.find((memory) => memory.path === "/INDEX.md") ??
    store.memories[0];

  const go = (next: Mode, path = selected?.path ?? "") => {
    const move = () => {
      setSelectedPath(path);
      setMode(next);
      setDirty(false);
    };
    if (!dirty) return move();
    Modal.confirm({
      title: "确定要放弃修改吗？",
      content: "还有内容没有保存，离开后会丢失。",
      okText: "放弃修改",
      cancelText: "继续编辑",
      onOk: move,
    });
  };

  const remove = (memory: MemoryItem) =>
    confirmAction(
      `确定要删除「${memory.path}」吗？`,
      "删除后智能体读不到这条记忆。历史版本会保留，可以在“变更记录”里恢复。",
      "删除",
      () => {
        applyMemoryChanges(store.id, [{ path: memory.path, content: null }]);
        setSelectedPath("");
        setMode("content");
      }
    );

  const editing = mode === "edit" || mode === "create";

  return (
    <div className="flex min-h-0 flex-1">
      <aside className="flex w-[280px] shrink-0 flex-col border-r border-[color:var(--yb-border-2)]">
        <div className="flex shrink-0 items-center gap-2 p-4 pb-2">
          <div className="min-w-0 flex-1">
            <SearchBox placeholder="搜索路径或内容" value={keyword} onChange={setKeyword} />
          </div>
          <Button
            type="secondary"
            icon={<IconPlus />}
            aria-label="新增记忆"
            title="新增记忆"
            disabled={archived}
            onClick={() => go("create")}
          />
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-2 pb-4">
          {visible.length > 0 ? (
            <MemoryTree
              memories={visible}
              selectedId={mode === "create" ? undefined : selected?.id}
              onSelect={(memory) => go(mode === "versions" ? "versions" : "content", memory.path)}
            />
          ) : (
            <p className="px-2 py-4 text-[14px] leading-[22px] text-[color:var(--color-text-3)]">
              {keyword ? "没有匹配的记忆" : "还没有记忆"}
            </p>
          )}
        </div>
      </aside>

      <section className="flex min-w-0 flex-1 flex-col" aria-label="记忆内容">
        {mode === "create" || selected ? (
          <header className="flex min-h-[56px] shrink-0 items-center justify-between gap-4 border-b border-[color:var(--yb-border-2)] px-6">
            <h2 className="min-w-0 truncate text-[16px] leading-6 font-semibold text-[color:var(--color-text-1)]">
              {mode === "create" ? "新增记忆" : selected?.path}
            </h2>
            {!editing && selected ? (
              <div className="flex shrink-0 items-center gap-2">
                <Radio.Group type="button" value={mode} onChange={(next: Mode) => go(next)}>
                  <Radio value="content">内容</Radio>
                  <Radio value="versions">版本（{memoryVersions(store, selected.id).length}）</Radio>
                </Radio.Group>
                <Button type="secondary" disabled={archived} onClick={() => go("edit")}>
                  编辑
                </Button>
                <Button type="secondary" status="danger" disabled={archived} onClick={() => remove(selected)}>
                  删除
                </Button>
              </div>
            ) : null}
          </header>
        ) : null}

        {editing ? (
          <MemoryEditor
            key={mode === "create" ? "create" : selected?.id}
            store={store}
            memory={mode === "create" ? undefined : selected}
            onDirty={() => setDirty(true)}
            onSaved={(path) => {
              setSelectedPath(path);
              setMode("content");
              setDirty(false);
            }}
            onCancel={() => go("content")}
          />
        ) : !selected ? (
          <PageLevelEmpty
            title="还没有记忆"
            description="可以自己写，也可以从过往会话里沉淀"
            actions={
              archived ? null : (
                <Button type="primary" onClick={() => go("create")}>
                  新增记忆
                </Button>
              )
            }
          />
        ) : mode === "versions" ? (
          <VersionHistory key={selected.id} store={store} memoryId={selected.id} />
        ) : (
          <div className="min-w-0 flex-1 overflow-y-auto p-6 text-[14px] leading-6 break-words whitespace-pre-wrap text-[color:var(--color-text-1)]">
            {selected.content}
          </div>
        )}
      </section>
    </div>
  );
}
