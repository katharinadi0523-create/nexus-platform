import { Modal } from "@arco-design/web-react";
import { globalMessage } from "@/components/aiux/patterns/globalMessage";
import {
  archiveMemoryStore,
  redactMemoryVersion,
  removeMemoryStore,
  type MemoryStore,
  type MemoryVersion,
} from "@/lib/mock/agentos/memory-stores";

function confirm(title: string, content: string, action: string, onOk: () => void) {
  Modal.confirm({
    title,
    content,
    okText: "确定",
    cancelText: "取消",
    onOk: () => {
      onOk();
      globalMessage.ok(action);
    },
  });
}

export function confirmArchiveStore(store: MemoryStore) {
  const mounted = store.mounts.length > 0 ? `已挂载它的 ${store.mounts.length} 个智能体，新会话将不再使用这个库。` : "";
  confirm(
    `确定要归档「${store.name}」吗？`,
    `归档后只能查看，不能修改或挂载，也不能取消归档。${mounted}`,
    "归档",
    () => archiveMemoryStore(store.id)
  );
}

export function confirmDeleteStore(store: MemoryStore, onDeleted?: () => void) {
  const mounted = store.mounts.length > 0 ? `挂载它的 ${store.mounts.length} 个智能体将读不到这些内容。` : "";
  confirm(
    `确定要删除「${store.name}」吗？`,
    `${store.memories.length} 条记忆和全部历史版本会一并删除，不可恢复。${mounted}只是不再使用时，可以改为归档。`,
    "删除",
    () => {
      removeMemoryStore(store.id);
      onDeleted?.();
    }
  );
}

export function confirmRedactVersion(storeId: string, version: MemoryVersion) {
  confirm(
    "确定要擦除这个版本的内容吗？",
    `${version.path} 在 ${version.createdAt} 的内容会永久清空，不可恢复。操作人、时间和操作类型仍会保留。`,
    "擦除",
    () => redactMemoryVersion(storeId, version.id)
  );
}

export { confirm as confirmAction };
