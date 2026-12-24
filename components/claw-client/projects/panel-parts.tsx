import type { ReactNode } from "react";
import { ArrowLeft } from "lucide-react";
import { AttachmentFileBadge } from "@/components/claw-client/conversation-events";
import type { SidebarFileRequest } from "@/components/claw-client/personal-chat-context";
import type { WorkFile } from "@/components/claw-client/work/work-types";

/** 项目各处共用的小块。 */

export const LIST = "mt-2 divide-y divide-[#ebeef5] rounded-[8px] border border-[#ebeef5]";
export const ICON_BUTTON = "flex h-7 w-7 shrink-0 items-center justify-center rounded-[6px] text-[#646c85] hover:bg-[rgba(15,19,31,0.05)] hover:text-[#0f131f]";
export const TEXT_BUTTON = "shrink-0 rounded-[6px] px-1.5 py-1 text-[12px] leading-[18px] text-[#184ff2] hover:bg-[#f5f7fc]";

export function PanelSection({ title, hint, action, children }: { title: string; hint?: string; action?: ReactNode; children: ReactNode }) {
  return (
    <section>
      <div className="flex min-h-7 items-center justify-between gap-3">
        <h3 className="text-[14px] leading-[22px] font-semibold text-[#0f131f]">{title}</h3>
        {action}
      </div>
      {hint ? <p className="text-[12px] leading-[18px] text-[#646c85]">{hint}</p> : null}
      {children}
    </section>
  );
}

/** 从列表点进来的一层：任务或文件。 */
export function PanelDetail({ title, note, icon, extra, onBack, children, footer }: { title: ReactNode; note?: ReactNode; icon?: ReactNode; extra?: ReactNode; onBack: () => void; children: ReactNode; footer?: ReactNode }) {
  return (
    <div className="flex h-full min-h-0 flex-col">
      <header className="flex shrink-0 items-center gap-2.5 border-b border-[#ebeef5] px-4 py-3">
        <button type="button" onClick={onBack} aria-label="返回" className={ICON_BUTTON}>
          <ArrowLeft className="h-4 w-4" />
        </button>
        {icon}
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-[14px] leading-[22px] font-semibold text-[#0f131f]">{title}</h2>
          {note ? <p className="truncate text-[12px] leading-[18px] text-[#646c85]">{note}</p> : null}
        </div>
        {extra}
      </header>
      {children}
      {footer}
    </div>
  );
}

export function FileChips({ files, onOpen }: { files: WorkFile[]; onOpen: (file: SidebarFileRequest) => void }) {
  return files.length ? (
    <div className="flex flex-wrap gap-2">
      {files.map((file) => (
        <button key={file.id} type="button" onClick={() => onOpen(file)} className="flex max-w-full items-center gap-2 rounded-[8px] border border-[#ebeef5] bg-white py-1.5 pr-3 pl-2 text-[13px] leading-5 text-[#292f42] hover:bg-[#fafbfe]">
          <AttachmentFileBadge name={file.name} />
          <span className="truncate">{file.name}</span>
        </button>
      ))}
    </div>
  ) : null;
}
