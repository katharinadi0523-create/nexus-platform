"use client";

import { useState } from "react";
import { ChevronRight } from "lucide-react";
import {
  EventDetailView,
  EventTimelineItemShell,
  type ProjectedEventData,
} from "../event-registry";

export interface SubAgentEventProps {
  event: ProjectedEventData;
  showConnector?: boolean;
  onOpenDetail?: () => void;
  onOpenSubAgent?: (agentName: string) => void;
}

export function SubAgentEvent({
  event,
  showConnector = false,
  onOpenDetail,
  onOpenSubAgent,
}: SubAgentEventProps) {
  const [open, setOpen] = useState(false);
  const extractedName = event.meta?.agentName ?? event.name.match(/「([^」]+)」/)?.[1] ?? event.name;
  const openAction =
    onOpenDetail ??
    event.meta?.onOpenDetail ??
    (onOpenSubAgent ? () => onOpenSubAgent(extractedName) : undefined);

  return (
    <EventTimelineItemShell
      event={event}
      open={open}
      onToggle={() => setOpen((prev) => !prev)}
      showConnector={showConnector}
      badgeNode={
        openAction ? (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              openAction();
            }}
            className="inline-flex shrink-0 items-center gap-0.5 rounded-[4px] bg-[#edf5ff] px-2 py-0.5 text-[11px] font-medium text-[#184ff2] transition hover:bg-[#dfeaff]"
          >
            查看调用过程
            <ChevronRight className="h-3 w-3" />
          </button>
        ) : null
      }
    >
      {event.details.map((item, idx) => (
        <EventDetailView key={`${event.key}-${idx}`} detail={item.detail} tool={item.tool} />
      ))}
    </EventTimelineItemShell>
  );
}
