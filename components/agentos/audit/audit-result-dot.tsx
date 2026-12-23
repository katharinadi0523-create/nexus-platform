"use client";

import { ListTableStatusDot, STATUS_DOT_COLOR } from "@/components/aiux/components/ListTableStatusDot";
import { AUDIT_RESULT_LABEL, type AuditResult } from "@/lib/mock/agentos/releases";

const RESULT_COLOR: Record<AuditResult, string> = {
  success: STATUS_DOT_COLOR.success,
  failed: STATUS_DOT_COLOR.failed,
  denied: STATUS_DOT_COLOR.warning,
};

export function AuditResultDot({ result }: { result: AuditResult }) {
  return <ListTableStatusDot color={RESULT_COLOR[result]} label={AUDIT_RESULT_LABEL[result]} />;
}
