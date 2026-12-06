"use client";

import { useState } from "react";
import {
  EventDetailView,
  EventTimelineItemShell,
  type ProjectedEventData,
} from "../event-registry";

export interface MemoryEventProps {
  event: ProjectedEventData;
  showConnector?: boolean;
}

export function MemoryEvent({ event, showConnector = false }: MemoryEventProps) {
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
