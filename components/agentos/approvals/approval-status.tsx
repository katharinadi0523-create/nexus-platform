"use client";

import { ListTableStatusDot, STATUS_DOT_COLOR } from "@/components/aiux/components/ListTableStatusDot";
import { currentStepIndex } from "@/lib/agentos/release-store";
import { APPROVAL_STATUS_LABEL, type ApprovalRequest, type ApprovalStatus } from "@/lib/mock/agentos/releases";

const STATUS_COLOR: Record<ApprovalStatus, string> = {
  pending: STATUS_DOT_COLOR.warning,
  approved: STATUS_DOT_COLOR.success,
  rejected: STATUS_DOT_COLOR.failed,
  withdrawn: STATUS_DOT_COLOR.stopped,
};

export function ApprovalStatusDot({ status }: { status: ApprovalStatus }) {
  return <ListTableStatusDot color={STATUS_COLOR[status]} label={APPROVAL_STATUS_LABEL[status]} />;
}

/** 现在卡在哪一步、等谁处理。 */
export function waitingText(approval: ApprovalRequest) {
  const step = approval.steps[currentStepIndex(approval)];
  if (!step) return "—";
  return step.approvers.filter((person) => person !== approval.applicant).join("、");
}
