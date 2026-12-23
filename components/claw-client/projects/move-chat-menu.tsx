"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { FolderKanban, Plus } from "lucide-react";
import type { WorkThread } from "@/components/claw-client/work/work-types";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useProjects } from "./project-store";

const ITEM = "flex h-9 w-full items-center gap-2 rounded-[8px] px-3 text-left text-[14px] text-[#292f42] hover:bg-[#f5f7fc]";

/** 把对话移到项目：选已有的，或者新建一个。 */
export function MoveChatMenu({ chat }: { chat: WorkThread }) {
  const router = useRouter();
  const { projects, moveChat } = useProjects();
  const [open, setOpen] = useState(false);
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button type="button" className="inline-flex h-8 items-center gap-1.5 rounded-[8px] px-2.5 text-[13px] text-[#292f42] hover:bg-[rgba(15,19,31,0.05)]">
          <FolderKanban className="h-4 w-4" strokeWidth={1.75} />
          移到项目
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" sideOffset={6} className="w-[280px] rounded-[12px] border-[#ebeef5] p-1.5">
        <p className="px-3 pt-1 pb-1.5 text-[12px] leading-[18px] text-[#646c85]">复制一份进项目，原来的对话还在。</p>
        <div className="max-h-[220px] overflow-y-auto">
          {projects.map((project) => (
            <button
              key={project.id}
              type="button"
              className={ITEM}
              onClick={() => {
                const taskId = moveChat(project.id, chat);
                router.push(`/claw-client?tab=project&projectId=${encodeURIComponent(project.id)}${taskId ? `&taskId=${encodeURIComponent(taskId)}` : ""}`);
              }}
            >
              <FolderKanban className="h-4 w-4 shrink-0 text-[#646c85]" strokeWidth={1.75} />
              <span className="truncate">{project.title}</span>
            </button>
          ))}
        </div>
        <button type="button" className={ITEM} onClick={() => router.push(`/claw-client?tab=project-new&fromChat=${encodeURIComponent(chat.id)}`)}>
          <Plus className="h-4 w-4 shrink-0 text-[#646c85]" strokeWidth={1.75} />
          新建项目
        </button>
      </PopoverContent>
    </Popover>
  );
}
