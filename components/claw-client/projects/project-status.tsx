import { cn } from "@/lib/utils";
import { isUnfinished, taskState, type ProjectTask } from "./project-types";

const TONES = {
  blue: { dot: "bg-[#184ff2]", text: "text-[#184ff2]" },
  orange: { dot: "bg-[#f18619]", text: "text-[#b45309]" },
  green: { dot: "bg-[#0cbf92]", text: "text-[#646c85]" },
  gray: { dot: "bg-[#9ca3b8]", text: "text-[#646c85]" },
};

interface Label {
  text: string;
  tone: keyof typeof TONES;
  live?: boolean;
}

export function taskLabel(task: ProjectTask): Label {
  switch (taskState(task)) {
    case "approve":
      return { text: "等你批准", tone: "orange" };
    case "offline":
      return { text: "设备离线", tone: "orange" };
    case "ready":
      return isUnfinished(task) ? { text: "没有做完", tone: "orange" } : { text: "等你看", tone: "blue" };
    case "running":
      return { text: task.turns.length > 1 && task.turns[task.turns.length - 2].run.status === "done" ? "修改中" : "进行中", tone: "blue", live: true };
    case "reporting":
      return { text: "汇报中", tone: "blue", live: true };
    case "stopped":
      return { text: "已停止", tone: "gray" };
    case "idle":
      return { text: "空闲", tone: "gray" };
    default:
      return task.origin !== "moved" && isUnfinished(task) ? { text: "没有做", tone: "gray" } : { text: "已完成", tone: "green" };
  }
}

export function StatusLabel({ label, className }: { label: Label; className?: string }) {
  const tone = TONES[label.tone];
  return (
    <span className={cn("inline-flex shrink-0 items-center gap-1.5 text-[12px] leading-[18px]", tone.text, className)}>
      <span className={cn("h-1.5 w-1.5 shrink-0 rounded-full", tone.dot, label.live && "animate-pulse")} aria-hidden="true" />
      {label.text}
    </span>
  );
}
