"use client";

import { useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { Button, Input, Modal, Select, Switch, TimePicker } from "@arco-design/web-react";
import { Pencil, Trash2 } from "lucide-react";
import { uid } from "@/components/claw-client/work/run-engine";
import { ORCHESTRATOR } from "@/components/claw-client/work/work-agents";
import { formatWorkTime } from "@/components/claw-client/work/work-format";
import { cn } from "@/lib/utils";
import { LeadField, MemberFields } from "./agent-fields";
import { ICON_BUTTON, LIST, PanelSection, TEXT_BUTTON } from "./panel-parts";
import { useProjects } from "./project-store";
import { openTasksOf, type Project, type ProjectMemory, type ProjectSchedule } from "./project-types";

function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <div>
      <div className="text-[14px] leading-[22px] text-[#292f42]">{label}</div>
      {hint ? <p className="text-[12px] leading-[18px] text-[#646c85]">{hint}</p> : null}
      <div className="mt-1.5">{children}</div>
    </div>
  );
}

function GeneralPage({ project, onClose }: { project: Project; onClose: () => void }) {
  const router = useRouter();
  const { updateProject, removeProject } = useProjects();
  const [draft, setDraft] = useState({ title: project.title, goal: project.goal, instructions: project.instructions });
  const changed = draft.title !== project.title || draft.goal !== project.goal || draft.instructions !== project.instructions;
  const remove = () =>
    Modal.confirm({
      title: "确定要删除这个项目吗？",
      content: `“${project.title}”的对话、任务和资料都会删除，不能恢复。你电脑上的文件不受影响。`,
      okText: "删除",
      okButtonProps: { status: "danger" },
      onOk: () => {
        onClose();
        router.push("/claw-client");
        removeProject(project.id);
      },
    });
  return (
    <div className="space-y-5">
      <Field label="名称">
        <Input value={draft.title} onChange={(title) => setDraft({ ...draft, title })} maxLength={30} aria-label="名称" />
      </Field>
      <Field label="目标" hint="主智能体按这个安排任务。">
        <Input.TextArea value={draft.goal} onChange={(goal) => setDraft({ ...draft, goal })} maxLength={200} autoSize={{ minRows: 2, maxRows: 4 }} placeholder="做到什么算完成" aria-label="目标" />
      </Field>
      <Field label="说明" hint="每个智能体开工前都会读。改了以后，新开的任务按新的来。">
        <Input.TextArea value={draft.instructions} onChange={(instructions) => setDraft({ ...draft, instructions })} maxLength={2000} autoSize={{ minRows: 4, maxRows: 8 }} placeholder="例如：金额一律写含税价；对外发出去的内容先给我看" aria-label="说明" />
      </Field>
      <Button type="primary" disabled={!changed || !draft.title.trim()} onClick={() => updateProject(project.id, { title: draft.title.trim(), goal: draft.goal.trim(), instructions: draft.instructions.trim() })}>
        保存
      </Button>
      <div className="divide-y divide-[#ebeef5] rounded-[8px] border border-[#ebeef5]">
        <div className="flex items-center gap-3 px-4 py-3">
          <span className="min-w-0 flex-1">
            <span className="block text-[14px] leading-[22px] text-[#292f42]">暂停项目</span>
            <span className="block text-[12px] leading-[18px] text-[#646c85]">任务都停在当前这一步，定时任务也不运行。</span>
          </span>
          <Switch checked={project.paused} onChange={(paused) => updateProject(project.id, { paused })} aria-label="暂停项目" />
        </div>
        <div className="flex items-center gap-3 px-4 py-3">
          <span className="min-w-0 flex-1">
            <span className="block text-[14px] leading-[22px] text-[#292f42]">删除项目</span>
            <span className="block text-[12px] leading-[18px] text-[#646c85]">对话、任务和资料一起删除，不能恢复。</span>
          </span>
          <Button status="danger" onClick={remove}>
            删除
          </Button>
        </div>
      </div>
    </div>
  );
}

function AgentPage({ project }: { project: Project }) {
  const { agents, updateProject, setLead } = useProjects();
  return (
    <div className="space-y-6">
      {project.leadId === ORCHESTRATOR.id ? (
        <PanelSection title="主智能体" hint="由平台默认提供，不用配置。你和它说话，它开任务、派给成员，再把结果告诉你。">
          {null}
        </PanelSection>
      ) : (
        <PanelSection title="主智能体" hint="只有一个，只能是 Claw。你和它说话，它开任务、派给成员，再把结果告诉你。">
          <div className="mt-2">
            <LeadField agents={agents} value={project.leadId} onChange={(id) => setLead(project.id, id)} />
          </div>
        </PanelSection>
      )}
      <PanelSection title={`成员智能体 ${project.members.length}`} hint="主智能体按分工派任务。没有合适的成员时，它自己做。">
        <MemberFields
          agents={agents}
          leadId={project.leadId}
          value={project.members}
          onChange={(members) => updateProject(project.id, { members })}
          onRemove={(agent, remove) => {
            const open = openTasksOf(project, agent.id);
            if (!open.length) remove();
            else Modal.confirm({ title: `确定要移除 ${agent.name} 吗？`, content: `它手上还有“${open.map((task) => task.title).join("”“")}”。移除后不再派新的，手上的会接着做完。`, okText: "移除", onOk: remove });
          }}
        />
      </PanelSection>
    </div>
  );
}

function MemoryPage({ project }: { project: Project }) {
  const { updateProject } = useProjects();
  const [draft, setDraft] = useState<Pick<ProjectMemory, "id" | "text">>();
  const save = (memories: ProjectMemory[]) => updateProject(project.id, { memories });
  const submit = () => {
    const text = draft?.text.trim();
    if (!draft || !text) return;
    const exists = project.memories.some((memory) => memory.id === draft.id);
    save(exists ? project.memories.map((memory) => (memory.id === draft.id ? { ...memory, text } : memory)) : [{ id: draft.id, text, source: "你", at: Date.now() }, ...project.memories]);
    setDraft(undefined);
  };
  const editor = (
    <div className="space-y-2">
      <Input.TextArea autoFocus value={draft?.text} onChange={(text) => draft && setDraft({ ...draft, text })} maxLength={300} autoSize={{ minRows: 2, maxRows: 5 }} placeholder="要主智能体一直记住的事" aria-label="记忆内容" />
      <div className="flex gap-2">
        <Button size="small" type="primary" disabled={!draft?.text.trim()} onClick={submit}>
          保存
        </Button>
        <Button size="small" type="secondary" onClick={() => setDraft(undefined)}>
          取消
        </Button>
      </div>
    </div>
  );
  const adding = draft && !project.memories.some((memory) => memory.id === draft.id);
  return (
    <PanelSection
      title={`记忆 ${project.memories.length}`}
      hint="主智能体从对话和任务结果里记下来的，派任务时带上用得到的。"
      action={
        <Button size="small" type="secondary" onClick={() => setDraft({ id: uid("memory"), text: "" })}>
          添加
        </Button>
      }
    >
      {adding ? <div className="mt-2">{editor}</div> : null}
      <ul className={LIST}>
        {project.memories.map((memory) => (
          <li key={memory.id} className="px-3 py-2.5">
            {draft?.id === memory.id ? (
              editor
            ) : (
              <div className="flex items-start gap-1">
                <span className="min-w-0 flex-1">
                  <span className="block text-[14px] leading-[22px] text-[#292f42]">{memory.text}</span>
                  <span className="block text-[12px] leading-[18px] text-[#646c85]">
                    {memory.source} · {formatWorkTime(memory.at)}
                  </span>
                </span>
                <button type="button" aria-label={`修改记忆：${memory.text.slice(0, 12)}`} className={ICON_BUTTON} onClick={() => setDraft({ id: memory.id, text: memory.text })}>
                  <Pencil className="h-4 w-4" />
                </button>
                <button type="button" aria-label={`删除记忆：${memory.text.slice(0, 12)}`} className={ICON_BUTTON} onClick={() => Modal.confirm({ title: "确定要删除这条记忆吗？", content: "删除后，主智能体派任务时不再带上它。", okText: "删除", onOk: () => save(project.memories.filter((item) => item.id !== memory.id)) })}>
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            )}
          </li>
        ))}
        {!project.memories.length ? <li className="px-3 py-6 text-center text-[14px] text-[#646c85]">还没有记忆</li> : null}
      </ul>
    </PanelSection>
  );
}

const REPEATS = ["每天", "每个工作日", "每周一", "每周五", "每月 1 日"];
const EMPTY = { title: "", content: "", repeat: REPEATS[1], time: "09:00" };

function SchedulePage({ project, onRun }: { project: Project; onRun: () => void }) {
  const { updateProject, runSchedule } = useProjects();
  const [draft, setDraft] = useState<typeof EMPTY>();
  const save = (schedules: ProjectSchedule[]) => updateProject(project.id, { schedules });
  const add = () => {
    if (!draft) return;
    save([...project.schedules, { ...draft, title: draft.title.trim(), content: draft.content.trim(), id: uid("schedule"), enabled: true }]);
    setDraft(undefined);
  };
  return (
    <PanelSection
      title={`定时任务 ${project.schedules.length}`}
      hint="到点交给主智能体去做。需要批准的操作照样会停下来问你。也可以直接对主智能体说，比如“每个工作日 9 点跑一遍测试”。"
      action={
        <Button size="small" type="secondary" onClick={() => setDraft(EMPTY)}>
          添加
        </Button>
      }
    >
      {draft ? (
        <div className="mt-2 space-y-3 rounded-[8px] border border-[#ebeef5] p-3">
          <Input value={draft.title} onChange={(title) => setDraft({ ...draft, title })} maxLength={30} placeholder="名称，例如：每日进度汇总" aria-label="定时任务名称" />
          <Input.TextArea value={draft.content} onChange={(content) => setDraft({ ...draft, content })} maxLength={500} autoSize={{ minRows: 2, maxRows: 5 }} placeholder="要做的事，和在主对话里说的一样" aria-label="要做的事" />
          <div className="flex gap-3">
            <Select className="flex-1" value={draft.repeat} onChange={(repeat: string) => setDraft({ ...draft, repeat })} options={REPEATS} aria-label="重复" />
            <TimePicker className="flex-1" format="HH:mm" value={draft.time} allowClear={false} onChange={(time) => setDraft({ ...draft, time })} aria-label="时间" />
          </div>
          <div className="flex gap-2">
            <Button size="small" type="primary" disabled={!draft.title.trim() || !draft.content.trim()} onClick={add}>
              保存
            </Button>
            <Button size="small" type="secondary" onClick={() => setDraft(undefined)}>
              取消
            </Button>
          </div>
        </div>
      ) : null}
      <ul className={LIST}>
        {project.schedules.map((schedule) => (
          <li key={schedule.id} className="px-3 py-2.5">
            <div className="flex items-center gap-2.5">
              <span className="min-w-0 flex-1 truncate text-[14px] leading-[22px] text-[#292f42]">{schedule.title}</span>
              <Switch size="small" checked={schedule.enabled} aria-label={`启用 ${schedule.title}`} onChange={(enabled) => save(project.schedules.map((item) => (item.id === schedule.id ? { ...item, enabled } : item)))} />
            </div>
            <p className="mt-0.5 text-[13px] leading-5 text-[#646c85]">{schedule.content}</p>
            <div className="mt-1 flex items-center gap-1 text-[12px] leading-[18px] text-[#646c85]">
              <span className="min-w-0 flex-1 truncate">
                {schedule.repeat} {schedule.time}
                {schedule.lastRunAt ? ` · 上次 ${formatWorkTime(schedule.lastRunAt)}` : ""}
              </span>
              <button
                type="button"
                aria-label={`立即运行 ${schedule.title}`}
                className={TEXT_BUTTON}
                onClick={() => {
                  runSchedule(project.id, schedule.id);
                  onRun();
                }}
              >
                立即运行
              </button>
              <button type="button" aria-label={`删除 ${schedule.title}`} className={ICON_BUTTON} onClick={() => Modal.confirm({ title: "确定要删除这个定时任务吗？", content: `“${schedule.title}”以后不再运行，已经开的任务不受影响。`, okText: "删除", onOk: () => save(project.schedules.filter((item) => item.id !== schedule.id)) })}>
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </li>
        ))}
        {!project.schedules.length ? <li className="px-3 py-6 text-center text-[14px] text-[#646c85]">还没有定时任务</li> : null}
      </ul>
    </PanelSection>
  );
}

const PAGES = [
  { key: "general", label: "通用" },
  { key: "agents", label: "智能体" },
  { key: "memory", label: "记忆" },
  { key: "schedule", label: "定时任务" },
] as const;

export function ProjectSettings({ project, onClose }: { project: Project; onClose: () => void }) {
  const [page, setPage] = useState<(typeof PAGES)[number]["key"]>("general");
  return (
    <Modal title="项目设置" visible onCancel={onClose} footer={null} style={{ width: 820 }} className="[&_.arco-modal-content]:!p-0">
      <div className="flex h-[min(600px,70vh)]">
        <nav aria-label="项目设置" className="w-[160px] shrink-0 space-y-0.5 border-r border-[#ebeef5] p-3">
          {PAGES.map((item) => (
            <button key={item.key} type="button" aria-current={page === item.key ? "page" : undefined} onClick={() => setPage(item.key)} className={cn("flex h-9 w-full items-center rounded-[8px] px-3 text-left text-[14px]", page === item.key ? "bg-[rgba(15,19,31,0.06)] font-medium text-[#0f131f]" : "text-[#292f42] hover:bg-[rgba(15,19,31,0.04)]")}>
              {item.label}
            </button>
          ))}
        </nav>
        <div className="min-w-0 flex-1 overflow-y-auto px-6 py-5">
          {page === "general" ? <GeneralPage project={project} onClose={onClose} /> : null}
          {page === "agents" ? <AgentPage project={project} /> : null}
          {page === "memory" ? <MemoryPage project={project} /> : null}
          {page === "schedule" ? <SchedulePage project={project} onRun={onClose} /> : null}
        </div>
      </div>
    </Modal>
  );
}
