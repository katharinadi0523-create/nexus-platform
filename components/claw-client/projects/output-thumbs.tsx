"use client";

import type { SidebarFileRequest } from "@/components/claw-client/personal-chat-context";
import type { WorkFile } from "@/components/claw-client/work/work-types";

const LINES_SHOWN = 14;

/** 缩小的文件内容，只用来认出是哪份文件。 */
function Preview({ file }: { file: WorkFile }) {
  const lines = (file.content ?? "").split("\n").filter((line) => line.trim() && !/^\|[-|\s:]+$/.test(line)).slice(0, LINES_SHOWN);
  if (!lines.length) return <span className="flex h-full items-center justify-center text-[12px] text-[#646c85]">{file.name.split(".").pop()?.toUpperCase()}</span>;
  const csv = file.name.endsWith(".csv");
  return (
    <span className="block space-y-[3px] text-[6px] leading-[9px] text-[#646c85]">
      {lines.map((line, index) => {
        const cells = csv ? line.split(",") : line.startsWith("|") ? line.split("|").slice(1, -1) : undefined;
        if (cells) {
          return (
            <span key={index} className="flex gap-1 border-b border-[#ebeef5]">
              {cells.map((cell, column) => (
                <span key={column} className="min-w-0 flex-1 truncate">
                  {cell.trim()}
                </span>
              ))}
            </span>
          );
        }
        return line.startsWith("#") ? (
          <span key={index} className="block text-[9px] leading-[12px] font-semibold text-[#0f131f]">
            {line.replace(/^#+\s*/, "")}
          </span>
        ) : (
          <span key={index} className="block">
            {line}
          </span>
        );
      })}
    </span>
  );
}

/** 挂在任务下面的产物缩略图，点开看全文。 */
export function OutputThumbs({ files, onOpen }: { files: WorkFile[]; onOpen: (file: SidebarFileRequest) => void }) {
  if (!files.length) return null;
  return (
    <div className="relative flex flex-wrap gap-3 pr-3 pb-3 pl-[46px]">
      <span aria-hidden className="absolute -top-1 left-[24px] h-[52px] w-[16px] rounded-bl-[8px] border-b border-l border-[#dfe2eb]" />
      {files.map((file) => (
        <button key={file.id} type="button" title={file.name} aria-label={`打开产物 ${file.name}`} onClick={() => onOpen(file)} className="group w-[116px] text-left">
          <span aria-hidden className="relative block h-[96px] overflow-hidden rounded-[8px] border border-[#dfe2eb] bg-white p-2 shadow-[0_1px_3px_rgba(15,19,31,0.08)] transition-colors group-hover:border-[#184ff2]">
            <Preview file={file} />
            <span className="absolute inset-x-0 bottom-0 h-6 bg-gradient-to-t from-white to-transparent" />
          </span>
          <span className="mt-1 block truncate text-[12px] leading-[18px] text-[#292f42] group-hover:text-[#184ff2]">{file.name}</span>
        </button>
      ))}
    </div>
  );
}
