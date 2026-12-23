import type { ApprovalAsk } from "@/components/claw-client/work/work-types";
import type { ChatGroup, GroupFile, GroupMessage } from "./group-chat-store";

/** 群里没人答复时，满 3 分钟自动拒绝。 */
export const APPROVAL_TIMEOUT_MS = 3 * 60 * 1000;

export type GroupApprovalStatus = "waiting" | "allowed" | "denied" | "expired";

/** Agent 在群里要征得同意的一次操作。由 @ 它的人批准。 */
export interface GroupApproval {
  asks: ApprovalAsk[];
  detail?: string;
  /** 谁 @ 的它，也由谁批准 */
  askedBy: string;
  status: GroupApprovalStatus;
  /** 排队时为 0，轮到它才开始计时 */
  expiresAt: number;
  /** 拒绝后怎么接着做 */
  deniedText: string;
  /** 允许后放进群资料库的文件 */
  file?: Omit<GroupFile, "id" | "at">;
}

/** 这句话会让 Agent 做哪些要先问的事。命中几类就一起问。 */
export function detectGroupAsks(text: string): { asks: ApprovalAsk[]; detail: string } | null {
  const asks: ApprovalAsk[] = [];
  const detail: string[] = [];
  const url = text.match(/(?:https?:\/\/)?((?:[\w-]+\.)+[a-z]{2,})(?:\/[^\s，。]*)?/i);
  if (url || /联网|上网|网站|网页|网址|搜索|搜一下/.test(text)) {
    const host = url?.[1] ?? "search.example.com";
    asks.push({ category: "network", question: `允许访问“${host}”？`, action: `访问 ${host}` });
    detail.push(`网址：${url?.[0] ?? `https://${host}`}`);
  }
  if (/发邮件|发送|发给|发出去/.test(text)) {
    asks.push({ category: "tool", question: "允许执行发送邮件？", action: "发送邮件" });
    detail.push("工具：发送邮件");
  }
  if (/删除|删掉|清理/.test(text)) {
    const name = text.match(/[《「“]([^》」”]{1,40})[》」”]/)?.[1];
    asks.push({ category: "file", question: name ? `允许删除文件“${name}”？` : "允许删除文件夹“群资料库”里的文件？", action: name ? `删除 ${name}` : "删除群资料库里的文件" });
    detail.push(`位置：群资料库${name ? ` / ${name}` : ""}`);
  }
  return asks.length ? { asks, detail: detail.join("\n") } : null;
}

const sameAgent = (a: GroupMessage, b: GroupMessage) => a.kind === "agent" && b.kind === "agent" && a.agentType === b.agentType && a.authorId === b.authorId;

/** 同一个 Agent 前面还有事没答复时，新的这条先排队。 */
export function enqueueAgentMessage(group: ChatGroup, message: GroupMessage): GroupMessage {
  const busy = group.messages.some((item) => sameAgent(item, message) && (item.queued || item.approval?.status === "waiting"));
  if (busy) return { ...message, queued: true };
  return message.approval ? { ...message, approval: { ...message.approval, expiresAt: Date.now() + APPROVAL_TIMEOUT_MS } } : message;
}

/** 答复一次审批，然后放行同一个 Agent 后面排队的消息，直到又遇到一条要问的。 */
export function settleApproval(group: ChatGroup, messageId: string, status: Exclude<GroupApprovalStatus, "waiting">): ChatGroup {
  const target = group.messages.find((item) => item.id === messageId);
  if (!target?.approval || target.queued || target.approval.status !== "waiting") return group;
  const now = Date.now();
  const files: GroupFile[] = status === "allowed" && target.approval.file ? [{ ...target.approval.file, id: `file-${messageId}`, at: now }] : [];
  let released = true;
  const messages = group.messages.map((item) => {
    if (item.id === messageId) return { ...item, approval: { ...target.approval!, status } };
    if (!released || !item.queued || !sameAgent(item, target)) return item;
    if (item.approval) released = false;
    return { ...item, queued: false, at: now, approval: item.approval && { ...item.approval, expiresAt: now + APPROVAL_TIMEOUT_MS } };
  });
  return { ...group, messages, files: [...(group.files ?? []), ...files] };
}

/** 轮到某个人答复的审批，先来的在前。 */
export function pendingGroupApprovals(group: ChatGroup, userId: string) {
  return group.messages.filter((item) => item.approval?.status === "waiting" && !item.queued && item.approval.askedBy === userId);
}
