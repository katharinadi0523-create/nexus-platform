import { PERSONAL_CLAW, type WorkAgent } from "@/components/claw-client/work/work-agents";
import { LEAD_CLAW_ID, type RunStatus, type WorkRun, type WorkStep, type WorkThread } from "@/components/claw-client/work/work-types";
import { stepsFor } from "./work-scripts";

const at = (value: string) => new Date(`${value}+08:00`).getTime();
const agent = (id: string, name: string, kind: WorkAgent["kind"], group: WorkAgent["group"]): WorkAgent => ({ ...PERSONAL_CLAW, id, name, kind, group });

const SUPPLIER = agent("a2a-supplier", "供应商询价 Agent", "a2a", "已发布");

function run(id: string, who: WorkAgent, prompt: string, status: RunStatus, options: Partial<WorkRun> & { steps?: WorkStep[] } = {}): WorkRun {
  const steps = options.steps ?? stepsFor(who, prompt);
  const waitingAt = steps.findIndex((step) => step.asks?.length);
  return {
    id,
    agentId: who.id,
    prompt,
    mode: "default",
    status,
    steps,
    shown: status === "done" ? steps.length : status === "waiting" ? waitingAt + 1 : 0,
    seconds: 0,
    approved: status === "done" ? steps.filter((step) => step.asks?.length).map((step) => step.id) : [],
    denied: [],
    ...options,
  };
}

export const WORK_THREADS: WorkThread[] = [
  {
    id: "chat-quote",
    title: "问 GPU 服务器报价",
    leadId: LEAD_CLAW_ID,
    allowed: [],
    summaries: {},
    updatedAt: at("2026-12-22T16:20"),
    messages: [
      { id: "cm-1", kind: "user", at: at("2026-12-22T16:12"), text: "@供应商询价 Agent 问一下 16 台 GPU 服务器的报价和交期。" },
      { id: "cm-2", kind: "task", taskId: "ct-1", at: at("2026-12-22T16:12") },
    ],
    tasks: [
      { id: "ct-1", title: "问服务器报价和交期", agentId: SUPPLIER.id, createdAt: at("2026-12-22T16:12"), updatedAt: at("2026-12-22T16:20"), runs: [run("cr-1", SUPPLIER, "问一下 16 台 GPU 服务器的报价和交期。", "done", { seconds: 246 })] },
    ],
  },
];
