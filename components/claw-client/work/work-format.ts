import type { RunStatus } from "./work-types";

const TIME_ZONE = "Asia/Shanghai";
const dayOf = (at: number) => new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE }).format(at);

/** 当天只写时间，其他写日期和时间。 */
export function formatWorkTime(at: number) {
  const time = new Intl.DateTimeFormat("zh-CN", { timeZone: TIME_ZONE, hour: "2-digit", minute: "2-digit", hour12: false }).format(at);
  return dayOf(at) === dayOf(Date.now()) ? time : `${dayOf(at).slice(5)} ${time}`;
}

export const RUN_STATUS: Record<RunStatus, { label: string; dot: string; text: string }> = {
  running: { label: "进行中", dot: "bg-[#184ff2]", text: "text-[#184ff2]" },
  waiting: { label: "等你批准", dot: "bg-[#f18619]", text: "text-[#b45309]" },
  done: { label: "已完成", dot: "bg-[#0cbf92]", text: "text-[#646c85]" },
  offline: { label: "设备离线", dot: "bg-[#9ca3b8]", text: "text-[#646c85]" },
  stopped: { label: "已停止", dot: "bg-[#9ca3b8]", text: "text-[#646c85]" },
};
