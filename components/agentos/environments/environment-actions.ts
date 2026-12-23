import { Modal } from "@arco-design/web-react";
import { globalMessage } from "@/components/aiux/patterns/globalMessage";
import { removeEnvironment, type EnvironmentRecord } from "@/lib/mock/agentos/environments";

/** 还有智能体在用的环境不能删，先说明原因。 */
export function confirmRemoveEnvironment(env: EnvironmentRecord, agentNames: string[], onRemoved?: () => void) {
  if (agentNames.length > 0) {
    Modal.info({
      title: `「${env.name}」还不能删除`,
      content: `${agentNames.join("、")}正在使用它。先给这些智能体换一个环境。`,
    });
    return;
  }
  Modal.confirm({
    title: `确定要删除「${env.name}」吗？`,
    content: "所有版本和构建记录会一起删除，不可恢复。",
    okText: "确定",
    cancelText: "取消",
    onOk: () => {
      removeEnvironment(env.id);
      globalMessage.ok("删除");
      onRemoved?.();
    },
  });
}
