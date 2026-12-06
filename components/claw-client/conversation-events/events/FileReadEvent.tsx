"use client";

import { useState } from "react";
import { ChevronDown, ChevronRight } from "lucide-react";
import {
  EventDetailView,
  EventTimelineItemShell,
  type ProjectedEventData,
} from "../event-registry";

export interface FileReadEventProps {
  event: ProjectedEventData;
  onPreview?: (preview: { file: string; content: string }) => void;
  showConnector?: boolean;
}

export function FileReadEvent({ event, onPreview, showConnector = false }: FileReadEventProps) {
  const [open, setOpen] = useState(false);

  const fileDetail = event.details.find((item) => item.detail?.type === "file")?.detail;
  const resolvedPreview =
    event.preview ??
    (fileDetail?.type === "file"
      ? { file: fileDetail.path.split("/").pop() || fileDetail.path, content: fileDetail.content }
      : undefined);

  const fileLink = (() => {
    if (event.running || !event.ok || !resolvedPreview || !onPreview) return null;
    const shortName = resolvedPreview.file;
    const marked = `「${shortName}」`;
    const at = event.name.indexOf(marked);
    if (at < 0) return null;
    return {
      before: event.name.slice(0, at),
      file: marked,
      after: event.name.slice(at + marked.length),
    };
  })();

  const hasDetails = event.details.some((item) => Boolean(item.detail));

  const customTitle = fileLink ? (
    <span className="flex min-w-0 items-center text-[13px] leading-5 text-[#646c85]">
      <button
        type="button"
        onClick={() => hasDetails && setOpen((value) => !value)}
        className="shrink-0 text-left hover:text-[#0f131f]"
      >
        {fileLink.before}
      </button>
      <button
        type="button"
        onClick={() => resolvedPreview && onPreview?.(resolvedPreview)}
        className="min-w-0 truncate text-[#184ff2] hover:underline"
        title="在右侧预览"
      >
        {fileLink.file}
      </button>
      {fileLink.after ? (
        <button
          type="button"
          onClick={() => hasDetails && setOpen((value) => !value)}
          className="inline-flex shrink-0 items-center gap-1 text-left hover:text-[#0f131f]"
        >
          <span>{fileLink.after}</span>
          {hasDetails ? (
            open ? (
              <ChevronDown className="h-3.5 w-3.5 text-[#9ca3b8]" />
            ) : (
              <ChevronRight className="h-3.5 w-3.5 text-[#9ca3b8]" />
            )
          ) : null}
        </button>
      ) : null}
    </span>
  ) : undefined;

  return (
    <EventTimelineItemShell
      event={event}
      open={open}
      onToggle={() => setOpen((prev) => !prev)}
      titleNode={customTitle}
      showConnector={showConnector}
    >
      {event.details.map((item, idx) => (
        <EventDetailView key={`${event.key}-${idx}`} detail={item.detail} tool={item.tool} />
      ))}
    </EventTimelineItemShell>
  );
}
