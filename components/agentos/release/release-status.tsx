"use client";

import { ListTableStatusDot, STATUS_DOT_COLOR } from "@/components/aiux/components/ListTableStatusDot";
import type { AgentRelease } from "@/lib/agentos/release-store";
import { VERSION_STATUS_LABEL, type VersionStatus } from "@/lib/mock/agentos/releases";

/** 智能体整体的上线情况；灰度和审批另外显示。 */
export type ReleaseStatus = "online" | "offline" | "unreleased";

export const RELEASE_STATUS_META: Record<ReleaseStatus, { label: string; color: string }> = {
  online: { label: "已上线", color: STATUS_DOT_COLOR.success },
  offline: { label: "已下架", color: STATUS_DOT_COLOR.stopped },
  unreleased: { label: "未发布", color: STATUS_DOT_COLOR.stopped },
};

export function releaseStatus({ online, canary, versions }: AgentRelease): ReleaseStatus {
  if (online || canary) return "online";
  return versions.some((item) => item.releasedAt) ? "offline" : "unreleased";
}

/** 可以提交发布的版本。有线上版本时，换回历史版本走回滚，不在这里选。 */
export function publishableVersions({ online, versions }: AgentRelease) {
  return versions.filter((item) => item.status === "draft" || item.status === "rejected" || (item.status === "history" && !online));
}

/** 有审批没走完、灰度没结束，或者没有新版本时，不能再发。 */
export function canPublish(release: AgentRelease) {
  return !release.pending && !release.canary && publishableVersions(release).length > 0;
}

export function ReleaseStatusDot({ release }: { release: AgentRelease }) {
  return <ListTableStatusDot {...RELEASE_STATUS_META[releaseStatus(release)]} />;
}

const VERSION_COLOR: Record<VersionStatus, string> = {
  draft: STATUS_DOT_COLOR.stopped,
  reviewing: STATUS_DOT_COLOR.warning,
  rejected: STATUS_DOT_COLOR.failed,
  canary: STATUS_DOT_COLOR.processing,
  online: STATUS_DOT_COLOR.success,
  history: STATUS_DOT_COLOR.stopped,
};

export function VersionStatusDot({ status }: { status: VersionStatus }) {
  return <ListTableStatusDot color={VERSION_COLOR[status]} label={VERSION_STATUS_LABEL[status]} />;
}
