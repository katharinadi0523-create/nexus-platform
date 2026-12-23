import { askKey, type ApprovalDecision, type ApprovalMode, type WorkFile, type WorkRun } from "./work-types";
import type { WorkAgent } from "./work-agents";

/** 一轮执行怎么开始、怎么往前走、怎么处理审批。对话和项目共用。 */

export const uid = (prefix: string) => `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;

export function newRun(agent: WorkAgent, prompt: string, mode: ApprovalMode, script: Pick<WorkRun, "steps" | "plan">): WorkRun {
  return {
    id: uid("run"),
    agentId: agent.id,
    prompt,
    mode,
    status: agent.online ? "running" : "offline",
    shown: 0,
    seconds: 0,
    approved: [],
    denied: [],
    ...script,
  };
}

/** 这一步要不要停下来问。 */
function mustAsk(run: WorkRun, index: number, allowed: string[]) {
  const step = run.steps[index];
  if (!step?.asks?.length || run.mode === "full" || run.approved.includes(step.id)) return false;
  return !step.asks.every((ask) => allowed.includes(askKey(ask)));
}

/** 停在一个还没有批准的操作上。停止以后接着做，这一步仍然要先问。 */
export function stuckOnApproval(run: WorkRun, allowed: string[]) {
  const step = run.steps[run.shown - 1];
  return Boolean(step) && !run.denied.includes(step.id) && mustAsk(run, run.shown - 1, allowed);
}

/** 往前走一步；没有下一步时就是做完了。 */
export function stepRun(run: WorkRun, allowed: string[]): WorkRun {
  if (run.shown >= run.steps.length) return { ...run, status: "done", seconds: run.seconds + 2 };
  const current = run.steps[run.shown - 1];
  const spent = current?.kind === "thinking" ? current.seconds : current ? 4 : 1;
  return { ...run, shown: run.shown + 1, seconds: run.seconds + spent, status: mustAsk(run, run.shown, allowed) ? "waiting" : "running" };
}

/** 跳过依赖了被拒绝步骤的后续步骤。 */
function dropDenied(run: WorkRun, stepId: string): WorkRun {
  const skipped = new Set([stepId]);
  const steps = run.steps.filter((step, index) => {
    if (index < run.shown || !step.needs || !skipped.has(step.needs)) return true;
    skipped.add(step.id);
    return false;
  });
  return {
    ...run,
    denied: [...run.denied, stepId],
    status: "running",
    steps: steps.map((step) => (step.kind === "answer" && step.deniedText ? { ...step, text: step.deniedText } : step)),
  };
}

/** 处理审批。allow 是以后不用再问的操作。 */
export function decideRun(run: WorkRun, decision: ApprovalDecision): { run: WorkRun; allow: string[] } {
  const step = run.steps[run.shown - 1];
  if (run.status !== "waiting" || !step) return { run, allow: [] };
  if (decision === "deny") return { run: dropDenied(run, step.id), allow: [] };
  return {
    run: { ...run, status: "running", approved: [...run.approved, step.id] },
    allow: decision === "session" ? (step.asks ?? []).map(askKey) : [],
  };
}

/** 这一轮交出来的文件。 */
export function deliveredFiles(run: WorkRun, by: string, at: number): WorkFile[] {
  return run.steps
    .slice(0, run.shown)
    .flatMap((step) =>
      step.kind === "delivery" && step.card.type === "file" ? [{ id: `file-${run.id}-${step.id}`, name: step.card.title, size: step.card.size ?? "", by, at, content: step.card.content }] : [],
    );
}

/** 同名文件用新的换掉旧的。 */
export function mergeFiles(current: WorkFile[], added: WorkFile[]) {
  return added.length ? [...added, ...current.filter((file) => !added.some((item) => item.name === file.name))] : current;
}

/** Agent 改名后，把写过的“@旧名”“交给 旧名”换成新名字。 */
export function agentNameSwapper(from: string, to: string, names: string[]) {
  const known = [...names].sort((a, b) => b.length - a.length).map((name) => name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  const pattern = new RegExp(`(@|交给 )(${known.join("|")})`, "g");
  return (text: string) => text.replace(pattern, (whole, lead: string, name: string) => (name === from ? `${lead}${to}` : whole));
}

export function renameInRun(run: WorkRun, swap: (text: string) => string): WorkRun {
  return { ...run, prompt: swap(run.prompt), steps: run.steps.map((step) => ("text" in step ? { ...step, text: swap(step.text) } : step)) };
}
