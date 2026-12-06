"use client";

import { useState } from "react";
import {
  EventDetailView,
  EventTimelineItemShell,
  type ProjectedEventData,
} from "../event-registry";

export interface TaskProgressEventProps {
  event: ProjectedEventData;
  showConnector?: boolean;
}

/**
 * 复用组件：任务更新 (`task_update`)、查看进度 (`progress`)、运行环境/沙箱 (`env`)、停止 (`stop`)、历史回顾 (`history`)。
 */
export function TaskProgressEvent({ event, showConnector = false }: TaskProgressEventProps) {
  const [open, setOpen] = useState(false);

  return (
    <EventTimelineItemShell
      event={event}
      open={open}
      onToggle={() => setOpen((prev) => !prev)}
      showConnector={showConnector}
    >
      {event.details.map((item, idx) => (
        <EventDetailView key={`${event.key}-${idx}`} detail={item.detail} tool={item.tool} />
      ))}
    </EventTimelineItemShell>
  );
}
