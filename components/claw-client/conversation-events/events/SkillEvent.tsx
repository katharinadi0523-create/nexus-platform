"use client";

import { useState } from "react";
import { BookOpen } from "lucide-react";
import {
  EventDetailView,
  EventTimelineItemShell,
  type ProjectedEventData,
} from "../event-registry";

export interface SkillEventProps {
  event: ProjectedEventData;
  showConnector?: boolean;
}

export function SkillEvent({ event, showConnector = false }: SkillEventProps) {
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

export interface SkillDeliveryCardProps {
  title: string;
  slug?: string;
  meta?: string;
  onClick?: () => void;
}

export function SkillDeliveryCard({ title, slug, meta, onClick }: SkillDeliveryCardProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex min-w-[200px] max-w-[280px] items-center gap-2.5 rounded-[12px] border border-[#ebeef5] bg-[#f8f9fc] px-3 py-2.5 text-left transition hover:border-[#c9d7f8] hover:bg-[#f4f7ff]"
    >
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[8px] bg-[#292f42] text-white">
        <BookOpen className="h-4 w-4" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[13px] font-medium text-[#0f131f]">{title}</span>
        <span className="block truncate text-[11px] text-[#646c85]">
          {slug ? `name: ${slug}` : meta || "技能已创建"}
        </span>
      </span>
    </button>
  );
}
