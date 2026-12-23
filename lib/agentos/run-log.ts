"use client";

import { createBrowserStore } from "@/lib/agentos/browser-store";

/** 使用端跑完的一次任务。平台端的 Trace、运行记录和 Token 用量都从这里读。 */
export interface LoggedRun {
  id: string;
  agentId: string;
  agentName: string;
  source: "对话" | "项目";
  user: string;
  input: string;
  output: string;
  seconds: number;
  inputTokens: number;
  outputTokens: number;
  finishedAt: number;
}

const MAX_RUNS = 100;
const store = createBrowserStore<LoggedRun[]>("agentos.runs.v1", []);

export const useRunLog = store.use;

export function logRun(run: Omit<LoggedRun, "inputTokens" | "outputTokens">) {
  const logged: LoggedRun = {
    ...run,
    inputTokens: 6_000 + run.seconds * 210 + run.input.length * 12,
    outputTokens: 400 + run.seconds * 24 + run.output.length * 3,
  };
  store.set((current) => [logged, ...current.filter((item) => item.id !== run.id)].slice(0, MAX_RUNS));
}
