"use client";

import { useEffect, useState } from "react";
import { ApprovalCard } from "@/components/claw-client/approval/approval-card";
import type { ApprovalDecision } from "@/components/claw-client/work/work-types";
import type { GroupApproval } from "./group-approval";

/** 群里的审批卡，多一个倒计时。 */
export function GroupApprovalCard({ agentName, approval, rest, onDecide }: { agentName: string; approval: GroupApproval; rest: number; onDecide: (decision: ApprovalDecision) => void }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);
  const seconds = Math.max(0, Math.ceil((approval.expiresAt - now) / 1000));
  const countdown = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")} 后自动拒绝`;
  return <ApprovalCard agentName={agentName} asks={approval.asks} detail={approval.detail} hint={rest ? `${countdown}，后面还有 ${rest} 项` : countdown} onDecide={onDecide} />;
}
