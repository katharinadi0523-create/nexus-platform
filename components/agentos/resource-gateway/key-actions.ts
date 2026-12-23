import { Modal } from "@arco-design/web-react";
import { globalMessage } from "@/components/aiux/patterns/globalMessage";
import {
  deleteGatewayKey,
  regenerateGatewayKey,
  setGatewayKeyEnabled,
  type GatewayKey,
} from "@/lib/mock/agentos/resource-gateway";

function disconnectNote(key: GatewayKey) {
  return key.clients.length > 0 ? `当前 ${key.clients.length} 个在线连接会断开。` : "";
}

export function toggleKey(key: GatewayKey) {
  if (!key.enabled) {
    setGatewayKeyEnabled(key.id, true);
    globalMessage.ok("启用");
    return;
  }
  const effect =
    key.type === "agent"
      ? "停用后这个 Agent 不能再用平台上的资源，给它派任务不受影响。"
      : "停用后它不能再用平台上的资源，之后可以重新启用。";
  Modal.confirm({
    title: `确定要停用「${key.name}」吗？`,
    content: `${effect}${disconnectNote(key)}`,
    okText: "停用",
    cancelText: "取消",
    onOk: () => {
      setGatewayKeyEnabled(key.id, false);
      globalMessage.ok("停用");
    },
  });
}

export function confirmRegenerateKey(key: GatewayKey, onRegenerated: (secret: string) => void) {
  Modal.confirm({
    title: `确定要重新生成「${key.name}」吗？`,
    content: `旧的 Key 立即失效，用到它的地方都要换成新的。能用的资源和限流不变。${disconnectNote(key)}`,
    okText: "重新生成",
    cancelText: "取消",
    onOk: () => onRegenerated(regenerateGatewayKey(key.id)),
  });
}

export function confirmDeleteKey(key: GatewayKey, onDeleted?: () => void) {
  Modal.confirm({
    title: `确定要删除「${key.name}」吗？`,
    content: `删除后 Key 立即失效，不能恢复。${disconnectNote(key)}`,
    okText: "删除",
    okButtonProps: { status: "danger" },
    cancelText: "取消",
    onOk: () => {
      deleteGatewayKey(key.id);
      globalMessage.ok("删除");
      onDeleted?.();
    },
  });
}
