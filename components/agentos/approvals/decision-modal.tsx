"use client";

import { ReasonModal } from "@/components/agentos/release/reason-modal";
import { globalMessage } from "@/components/aiux/patterns/globalMessage";
import { currentStepIndex, decideApproval } from "@/lib/agentos/release-store";
import { approveImage } from "@/lib/mock/agentos/environments";
import type { ApprovalRequest } from "@/lib/mock/agentos/releases";

export type Decision = "approved" | "rejected";

/** 全部通过后会自动发生的事。 */
export function effectText({ effect }: ApprovalRequest) {
  switch (effect?.kind) {
    case "release":
      return effect.canaryPercent ? `${effect.version} 自动开始灰度，先给 ${effect.canaryPercent}% 的新会话` : `${effect.version} 自动全量上线`;
    case "target":
      return "新的渠道和可用范围自动生效";
    case "image":
      return "镜像可以在执行环境里选用";
    case "knowledge":
      return "资源自动添加到本空间，只读";
    default:
      return undefined;
  }
}

export function DecisionModal({
  approval,
  decision,
  onClose,
}: {
  approval: ApprovalRequest;
  /** 不传就是关闭 */
  decision?: Decision;
  onClose: () => void;
}) {
  const approving = decision === "approved";
  const index = currentStepIndex(approval);
  const next = approval.steps[index + 1];
  const effect = effectText(approval);
  const description = approving
    ? next
      ? `通过后转给「${next.name}」。`
      : effect
        ? `这是最后一步，通过后${effect}。`
        : "这是最后一步，通过后申请立即生效。"
    : "驳回后申请结束，申请人可以修改后重新提交。";

  return (
    <ReasonModal
      title={approving ? "通过申请" : "驳回申请"}
      description={description}
      label={approving ? "审批意见（选填）" : "驳回原因"}
      placeholder={approving ? "需要申请人注意的地方" : "说明哪里需要修改"}
      okText={approving ? "通过" : "驳回"}
      danger={!approving}
      optional={approving}
      visible={Boolean(decision)}
      onClose={onClose}
      onSubmit={(comment) => {
        if (!decision) return;
        const finished = decideApproval(approval.id, decision, comment);
        if (finished?.effect?.kind === "image") approveImage(finished.effect.imageId, approving, comment);
        globalMessage.ok(approving ? "通过" : "驳回");
      }}
    />
  );
}
