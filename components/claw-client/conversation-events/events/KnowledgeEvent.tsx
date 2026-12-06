"use client";

import { useState } from "react";
import {
  EventDetailView,
  EventTimelineItemShell,
  type ProjectedEventData,
} from "../event-registry";

export interface KnowledgeEventProps {
  event: ProjectedEventData;
  showConnector?: boolean;
}

/**
 * 复用组件：知识/知识库 (`knowledge`)、术语库 (`term_bank`)、数据库 (`database`)。
 */
export function KnowledgeEvent({ event, showConnector = false }: KnowledgeEventProps) {
  const [open, setOpen] = useState(false);

  const scopeBadge =
    event.category === "term_bank"
      ? "术语库"
      : event.category === "database"
        ? "数据库"
        : "知识库";

  return (
    <EventTimelineItemShell
      event={event}
      open={open}
      onToggle={() => setOpen((prev) => !prev)}
      showConnector={showConnector}
      badgeNode={
        <span className="shrink-0 rounded-[4px] bg-[#f5f7fc] px-1.5 py-0.5 text-[10px] text-[#646c85]">
          {scopeBadge}
        </span>
      }
    >
      {event.details.map((item, idx) => (
        <EventDetailView key={`${event.key}-${idx}`} detail={item.detail} tool={item.tool} />
      ))}
    </EventTimelineItemShell>
  );
}
