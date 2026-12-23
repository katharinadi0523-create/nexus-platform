"use client";

import Link from "next/link";
import { ListTableStatusDot, STATUS_DOT_COLOR } from "@/components/aiux/components/ListTableStatusDot";
import { LIST_TABLE_NAME_LINK_CLASSNAME } from "@/components/aiux/patterns/listTableNameLink";
import {
  IMAGE_STATUS_LABEL,
  latestReady,
  SANDBOX_STATUS_LABEL,
  VERSION_STATUS_LABEL,
  type EnvironmentRecord,
  type ImageStatus,
  type SandboxStatus,
  type VersionStatus,
} from "@/lib/mock/agentos/environments";

const VERSION_COLOR: Record<VersionStatus, string> = {
  building: STATUS_DOT_COLOR.processing,
  ready: STATUS_DOT_COLOR.success,
  failed: STATUS_DOT_COLOR.failed,
  disabled: STATUS_DOT_COLOR.stopped,
};

const IMAGE_COLOR: Record<ImageStatus, string> = {
  ready: STATUS_DOT_COLOR.success,
  checking: STATUS_DOT_COLOR.processing,
  pending: STATUS_DOT_COLOR.warning,
  failed: STATUS_DOT_COLOR.failed,
};

const SANDBOX_COLOR: Record<SandboxStatus, string> = {
  starting: STATUS_DOT_COLOR.processing,
  running: STATUS_DOT_COLOR.running,
  idle: STATUS_DOT_COLOR.warning,
  recycled: STATUS_DOT_COLOR.stopped,
  abnormal: STATUS_DOT_COLOR.failed,
};

export function VersionStatusDot({ status }: { status: VersionStatus }) {
  return <ListTableStatusDot color={VERSION_COLOR[status]} label={VERSION_STATUS_LABEL[status]} />;
}

export function ImageStatusDot({ status }: { status: ImageStatus }) {
  return <ListTableStatusDot color={IMAGE_COLOR[status]} label={IMAGE_STATUS_LABEL[status]} />;
}

export function SandboxStatusDot({ status }: { status: SandboxStatus }) {
  return <ListTableStatusDot color={SANDBOX_COLOR[status]} label={SANDBOX_STATUS_LABEL[status]} />;
}

/** 环境的状态：自托管看连接，其余看最新一次构建。旧版本还能用时不算失败。 */
export type EnvironmentStatus = "ready" | "building" | "failed" | "disconnected";

export const ENVIRONMENT_STATUS_LABEL: Record<EnvironmentStatus, string> = {
  ready: "可用",
  building: "构建中",
  failed: "不可用",
  disconnected: "未连接",
};

const ENVIRONMENT_COLOR: Record<EnvironmentStatus, string> = {
  ready: STATUS_DOT_COLOR.success,
  building: STATUS_DOT_COLOR.processing,
  failed: STATUS_DOT_COLOR.failed,
  disconnected: STATUS_DOT_COLOR.stopped,
};

export function environmentStatus(env: EnvironmentRecord): EnvironmentStatus {
  if (env.host) return env.host.connected ? "ready" : "disconnected";
  if (env.versions[0]?.status === "building") return "building";
  return latestReady(env) ? "ready" : "failed";
}

export function EnvironmentStatusDot({ env }: { env: EnvironmentRecord }) {
  const status = environmentStatus(env);
  return <ListTableStatusDot color={ENVIRONMENT_COLOR[status]} label={ENVIRONMENT_STATUS_LABEL[status]} />;
}

export function EnvironmentLink({ env, tab }: { env: EnvironmentRecord; tab?: string }) {
  return (
    <Link href={`/environments/${env.id}${tab ? `?tab=${tab}` : ""}`} className={LIST_TABLE_NAME_LINK_CLASSNAME}>
      {env.name}
    </Link>
  );
}
