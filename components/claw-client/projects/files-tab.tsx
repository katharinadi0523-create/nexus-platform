"use client";

import { Button, Modal } from "@arco-design/web-react";
import { Trash2 } from "lucide-react";
import { useRef, type ReactNode } from "react";
import { AttachmentFileBadge } from "@/components/claw-client/conversation-events";
import type { SidebarFileRequest } from "@/components/claw-client/personal-chat-context";
import { mergeFiles, uid } from "@/components/claw-client/work/run-engine";
import { formatWorkTime } from "@/components/claw-client/work/work-format";
import type { WorkFile } from "@/components/claw-client/work/work-types";
import { ICON_BUTTON, LIST, PanelSection } from "./panel-parts";
import { useProjects } from "./project-store";
import type { Project } from "./project-types";

const sizeOf = (bytes: number) => (bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`);

export function UploadButton({ onAdd, children }: { onAdd: (files: WorkFile[]) => void; children: ReactNode }) {
  const inputRef = useRef<HTMLInputElement>(null);
  return (
    <>
      <input
        ref={inputRef}
        type="file"
        multiple
        className="hidden"
        aria-label="上传文件"
        onChange={(event) => {
          onAdd(Array.from(event.target.files ?? []).map((file) => ({ id: uid("file"), name: file.name, size: sizeOf(file.size), by: "你", at: Date.now() })));
          event.target.value = "";
        }}
      />
      <Button size="small" type="secondary" onClick={() => inputRef.current?.click()}>
        {children}
      </Button>
    </>
  );
}

/** 资料：每个任务都能用的文件。 */
export function FilesTab({ project, onOpenFile }: { project: Project; onOpenFile: (file: SidebarFileRequest) => void }) {
  const { updateProject } = useProjects();
  const save = (files: WorkFile[]) => updateProject(project.id, { files });
  return (
    <PanelSection title={`文件 ${project.files.length}`} hint="每个任务都能用。任务的产物要点“加入资料”才会放进来。" action={<UploadButton onAdd={(files) => save(mergeFiles(project.files, files))}>上传</UploadButton>}>
      <ul className={LIST}>
        {project.files.map((file) => (
          <li key={file.id} className="flex items-center gap-2.5 px-3 py-2.5">
            <AttachmentFileBadge name={file.name} />
            <button type="button" onClick={() => onOpenFile(file)} className="min-w-0 flex-1 text-left hover:text-[#184ff2]">
              <span className="block truncate text-[14px] leading-[22px]">{file.name}</span>
              <span className="block truncate text-[12px] leading-[18px] text-[#646c85]">
                {file.by} · {formatWorkTime(file.at)} · {file.size}
              </span>
            </button>
            <button
              type="button"
              aria-label={`删除 ${file.name}`}
              className={ICON_BUTTON}
              onClick={() => Modal.confirm({ title: "确定要删除这个文件吗？", content: `删除“${file.name}”后，后面的任务就用不到它了。`, okText: "删除", onOk: () => save(project.files.filter((item) => item.id !== file.id)) })}
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </li>
        ))}
        {!project.files.length ? <li className="px-3 py-6 text-center text-[14px] text-[#646c85]">还没有文件</li> : null}
      </ul>
    </PanelSection>
  );
}
