"use client";

import { useState } from "react";
import {
  EventDetailView,
  EventTimelineItemShell,
  type ProjectedEventData,
} from "../event-registry";

export interface PluginToolEventProps {
  event: ProjectedEventData;
  showConnector?: boolean;
}

/**
 * 复用组件：MCP (`mcp`)、OpenAPI (`openapi`)、工作流 (`workflow`)、第三方工具 (`third_party`/`other`)。
 */
export function PluginToolEvent({ event, showConnector = false }: PluginToolEventProps) {
  const [open, setOpen] = useState(false);

  const kindTag =
    event.category === "mcp"
      ? "MCP"
      : event.category === "openapi"
        ? "OpenAPI"
        : event.category === "workflow"
          ? "工作流"
          : event.category === "third_party"
            ? "第三方工具"
            : null;

  return (
    <EventTimelineItemShell
      event={event}
      open={open}
      onToggle={() => setOpen((prev) => !prev)}
      showConnector={showConnector}
      badgeNode={
        kindTag ? (
          <span className="shrink-0 rounded-[4px] bg-[#f5f7fc] px-1.5 py-0.5 text-[10px] text-[#646c85]">
            {kindTag}
          </span>
        ) : null
      }
    >
      {event.details.map((item, idx) => (
        <EventDetailView key={`${event.key}-${idx}`} detail={item.detail} tool={item.tool} />
      ))}
    </EventTimelineItemShell>
  );
}
