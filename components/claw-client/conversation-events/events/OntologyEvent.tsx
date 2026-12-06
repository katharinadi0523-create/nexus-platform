"use client";

import { useState } from "react";
import {
  EventDetailView,
  EventTimelineItemShell,
  type ProjectedEventData,
} from "../event-registry";

export interface OntologyEventProps {
  event: ProjectedEventData;
  showConnector?: boolean;
}

export function OntologyQueryEvent({ event, showConnector = false }: OntologyEventProps) {
  const [open, setOpen] = useState(false);

  return (
    <EventTimelineItemShell
      event={event}
      open={open}
      onToggle={() => setOpen((prev) => !prev)}
      showConnector={showConnector}
      badgeNode={
        event.meta?.sceneName ? (
          <span className="shrink-0 rounded-[4px] bg-[#f5f7fc] px-1.5 py-0.5 text-[11px] text-[#4a5169]">
            {event.meta.sceneName}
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

export function OntologyActionEvent({ event, showConnector = false }: OntologyEventProps) {
  const [open, setOpen] = useState(false);

  return (
    <EventTimelineItemShell
      event={event}
      open={open}
      onToggle={() => setOpen((prev) => !prev)}
      showConnector={showConnector}
      badgeNode={
        event.meta?.targetName ? (
          <span className="shrink-0 rounded-[4px] bg-[#edf5ff] px-1.5 py-0.5 text-[11px] text-[#184ff2]">
            {event.meta.targetName}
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
