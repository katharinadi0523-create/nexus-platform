"use client";

import { Tag } from "@arco-design/web-react";
import { ListTableStatusDot, STATUS_DOT_COLOR } from "@/components/aiux/components/ListTableStatusDot";
import {
  ALERT_HANDLE_LABEL,
  ALERT_LEVEL_LABEL,
  ALERT_METRIC_LABEL,
  type AlertHandleState,
  type AlertLevel,
  type AlertMetricState,
} from "@/lib/mock/agentos/monitoring";

const HANDLE_COLOR: Record<AlertHandleState, string> = {
  todo: STATUS_DOT_COLOR.failed,
  doing: STATUS_DOT_COLOR.processing,
  closed: STATUS_DOT_COLOR.stopped,
};

export function AlertLevelTag({ level }: { level: AlertLevel }) {
  return (
    <Tag bordered={false} color={level === "critical" ? "red" : "orange"} className="shrink-0">
      {ALERT_LEVEL_LABEL[level]}
    </Tag>
  );
}

export function AlertMetricDot({ state }: { state: AlertMetricState }) {
  return (
    <ListTableStatusDot
      color={state === "firing" ? STATUS_DOT_COLOR.failed : STATUS_DOT_COLOR.success}
      label={ALERT_METRIC_LABEL[state]}
    />
  );
}

export function AlertHandleDot({ state }: { state: AlertHandleState }) {
  return <ListTableStatusDot color={HANDLE_COLOR[state]} label={ALERT_HANDLE_LABEL[state]} />;
}
