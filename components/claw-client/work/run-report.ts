import { CURRENT_USER } from "@/lib/agentos/agent-store";
import { logRun, type LoggedRun } from "@/lib/agentos/run-log";
import type { WorkAgent } from "./work-agents";
import type { WorkRun } from "./work-types";

/** 把刚跑完的任务报给平台端。个人 Claw 和自己电脑上的 Agent 不属于空间，不上报。 */
export function reportFinished(source: LoggedRun["source"], before: WorkRun[], after: WorkRun[], agents: WorkAgent[]) {
  const running = new Set(before.filter((run) => run.status === "running").map((run) => run.id));
  for (const run of after) {
    if (run.status !== "done" || !running.has(run.id)) continue;
    const agent = agents.find((item) => item.id === run.agentId);
    if (agent?.group !== "已发布") continue;
    const answer = run.steps.findLast((step) => step.kind === "answer");
    logRun({
      id: run.id,
      agentId: agent.id,
      agentName: agent.name,
      source,
      user: CURRENT_USER,
      input: run.prompt,
      output: answer?.kind === "answer" ? answer.text : "",
      seconds: run.seconds,
      finishedAt: Date.now(),
    });
  }
}
