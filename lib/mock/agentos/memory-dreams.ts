"use client";

import { createBrowserStore } from "@/lib/agentos/browser-store";
import { formatDateTime } from "@/lib/agentos/format";
import {
  addMemoryStore,
  applyMemoryChanges,
  CURRENT_USER,
  type MemoryItem,
  type MemoryStore,
} from "./memory-stores";

export type DreamStatus = "running" | "pending_review" | "published" | "dismissed" | "failed";
export type DreamModel = "standard" | "advanced";

/** 沉淀后的一处变化。before 为空是新增，after 为空是删除。 */
export interface DreamChange {
  path: string;
  before: string | null;
  after: string | null;
}

export interface DreamJob {
  id: string;
  name: string;
  storeId: string;
  storeName: string;
  useStoreContent: boolean;
  sessionIds: string[];
  instructions: string;
  model: DreamModel;
  status: DreamStatus;
  tokens: number;
  creator: string;
  createdAt: string;
  changes: DreamChange[];
}

export interface DreamInput {
  storeId: string;
  useStoreContent: boolean;
  sessionIds: string[];
  instructions: string;
  model: DreamModel;
}

export interface DreamSession {
  id: string;
  agentName: string;
  title: string;
  updatedAt: string;
  /** 从会话里整理出来的要点 */
  points: string[];
}

export const DREAM_SESSIONS: DreamSession[] = [
  { id: "sess-ops-1222", agentName: "运维值守 Claw", title: "晚高峰网关抖动", updatedAt: "2026-12-22 20:31", points: ["报表服务慢查询会占满网关连接池。", "晚高峰扩容连接池后约 3 分钟恢复。"] },
  { id: "sess-ops-1220", agentName: "运维值守 Claw", title: "认证服务证书到期", updatedAt: "2026-12-20 15:16", points: ["认证证书每年 12 月到期，提前 15 天更换。"] },
  { id: "sess-tender-1219", agentName: "标书审查 Agent", title: "试点计划对齐", updatedAt: "2026-12-19 18:50", points: ["试点完成时间改为 2027 年 1 月 15 日前。"] },
  { id: "sess-tender-1222", agentName: "标书审查 Agent", title: "安全条款复核", updatedAt: "2026-12-22 11:46", points: ["客户要求在方案里附上访问审计样例。", "日志至少保留 180 天。"] },
  { id: "sess-research-1221", agentName: "科研 Claw", title: "实验方案对比", updatedAt: "2026-12-21 10:30", points: ["对比实验方案时，先统一样本量口径。"] },
  { id: "sess-office-1222", agentName: "办公助理 Claw", title: "周例会纪要整理", updatedAt: "2026-12-22 17:20", points: ["纪要先写决定和负责人，再写讨论过程。"] },
];

const GATEWAY_BEFORE =
  "# 误报特征\n\n- 每天 02:00 备份期间，磁盘 IO 告警可以忽略。";
const GATEWAY_AFTER =
  "# 误报特征\n\n- 每天 02:00 到 02:40 备份期间，磁盘 IO 告警可以忽略。\n- 新节点加入集群的前 10 分钟，心跳告警可以忽略。";

const INITIAL: DreamJob[] = [
  {
    id: "job-customer-v2",
    name: "某局项目记忆沉淀",
    storeId: "store-customer-bureau",
    storeName: "某局项目记忆",
    useStoreContent: true,
    sessionIds: ["sess-tender-1219", "sess-tender-1222"],
    instructions: "合并重复的客户要求，检查承诺时间是否有冲突。",
    model: "advanced",
    status: "pending_review",
    tokens: 28640,
    creator: "赵士杰",
    createdAt: "2026-12-23 08:32",
    changes: [
      {
        path: "/客户/安全要求.md",
        before: null,
        after: "# 安全要求\n\n- 方案里附上访问审计样例。\n- 日志至少保留 180 天。",
      },
      {
        path: "/项目/时间承诺.md",
        before: "# 时间承诺\n\n- 试点最晚 2027 年 1 月 15 日完成。\n- 首轮环境检查在 12 月 30 日前完成。",
        after: "# 时间承诺\n\n- 试点最晚 2027 年 1 月 15 日完成，此前说的 12 月底已作废。\n- 首轮环境检查在 12 月 30 日前完成。",
      },
      {
        path: "/沟通注意事项.md",
        before: "# 沟通注意事项\n\n- 先讲私有化部署和可回滚，再讲功能。\n- 不用公网模型的案例作为主要证据。",
        after: "# 沟通注意事项\n\n- 先讲私有化部署和可回滚，再讲功能。\n- 不用公网模型的案例作为主要证据。\n- 涉及安全的问题直接找李工确认。",
      },
    ],
  },
  {
    id: "job-claw-running",
    name: "科研 Claw 自带记忆沉淀",
    storeId: "store-claw-native",
    storeName: "科研 Claw 自带记忆",
    useStoreContent: true,
    sessionIds: ["sess-research-1221"],
    instructions: "",
    model: "standard",
    status: "running",
    tokens: 17420,
    creator: "雷艳艳",
    createdAt: "2026-12-23 09:40",
    changes: [],
  },
  {
    id: "job-ops-published",
    name: "告警处置经验沉淀",
    storeId: "store-ops-runbook",
    storeName: "运维处置经验",
    useStoreContent: true,
    sessionIds: [],
    instructions: "只保留能复用的判断方法。",
    model: "advanced",
    status: "published",
    tokens: 52380,
    creator: "邸若楠",
    createdAt: "2026-12-20 02:00",
    changes: [
      {
        path: "/INDEX.md",
        before: "# 运维处置经验\n\n- 处置步骤：/处置步骤\n- 误报特征：/误报特征.md",
        after:
          "# 运维处置经验\n\n- 处置步骤：/处置步骤，按系统分文件\n- 误报特征：/误报特征.md\n- 系统依赖：/系统/依赖关系.md",
      },
      { path: "/误报特征.md", before: GATEWAY_BEFORE, after: GATEWAY_AFTER },
    ],
  },
  {
    id: "job-sales-failed",
    name: "售前方法沉淀",
    storeId: "store-sales-playbook",
    storeName: "售前方法",
    useStoreContent: true,
    sessionIds: [],
    instructions: "",
    model: "standard",
    status: "failed",
    tokens: 6180,
    creator: "陈雨桐",
    createdAt: "2026-12-16 15:02",
    changes: [],
  },
];

const store = createBrowserStore<DreamJob[]>("agentos.memory-dreams.v1", INITIAL);
export const useDreamJobs = store.use;

const INDEX_PATH = "/INDEX.md";

function buildIndex(target: MemoryStore, memories: Pick<MemoryItem, "path">[]) {
  const lines = memories
    .map((memory) => memory.path)
    .filter((path) => path !== INDEX_PATH)
    .sort((a, b) => a.localeCompare(b, "zh-CN"))
    .map((path) => `- ${path}`);
  return `# ${target.name}\n\n${lines.join("\n")}`;
}

function buildChanges(target: MemoryStore, input: DreamInput, day: string): DreamChange[] {
  const contentOf = (path: string) => target.memories.find((memory) => memory.path === path)?.content ?? null;
  const changes: DreamChange[] = [];
  const sessions = DREAM_SESSIONS.filter((session) => input.sessionIds.includes(session.id));

  if (sessions.length > 0) {
    const path = `/会话要点/${day}.md`;
    const sections = sessions.map((session) => `## ${session.title}\n\n${session.points.map((point) => `- ${point}`).join("\n")}`);
    changes.push({ path, before: contentOf(path), after: `# ${day} 会话要点\n\n${sections.join("\n\n")}` });
  }
  if (input.useStoreContent) {
    const paths = [...new Set([...target.memories.map((memory) => memory.path), ...changes.map((change) => change.path)])];
    changes.push({ path: INDEX_PATH, before: contentOf(INDEX_PATH), after: buildIndex(target, paths.map((path) => ({ path }))) });
  }
  return changes.filter((change) => change.before !== change.after);
}

export function addDreamJob(target: MemoryStore, input: DreamInput) {
  const createdAt = formatDateTime(Date.now());
  const inputLength =
    (input.useStoreContent ? target.memories.reduce((total, memory) => total + memory.content.length, 0) : 0) +
    input.sessionIds.length * 4200;
  const job: DreamJob = {
    id: `job-${Date.now().toString(36)}`,
    name: `${target.name}沉淀`,
    storeName: target.name,
    ...input,
    status: "pending_review",
    tokens: 5200 + inputLength,
    creator: CURRENT_USER,
    createdAt,
    changes: buildChanges(target, input, createdAt.slice(0, 10)),
  };
  store.set((jobs) => [job, ...jobs]);
  return job;
}

function setStatus(id: string, status: DreamStatus) {
  store.set((jobs) => jobs.map((job) => (job.id === id ? { ...job, status } : job)));
}

export function dismissDreamJob(id: string) {
  setStatus(id, "dismissed");
}

export function publishDreamJob(job: DreamJob) {
  applyMemoryChanges(
    job.storeId,
    job.changes.map(({ path, after }) => ({ path, content: after })),
    { type: "dream", name: job.name }
  );
  setStatus(job.id, "published");
}

/** 原记忆库不动，把沉淀后的内容存成一个新库。 */
export function saveDreamAsNewStore(job: DreamJob, target: MemoryStore, name: string) {
  const changed = new Map(job.changes.map((change) => [change.path, change.after]));
  const kept = target.memories.filter((memory) => !changed.has(memory.path)).map(({ path, content }) => ({ path, content }));
  const added = job.changes.flatMap(({ path, after }) => (after === null ? [] : [{ path, content: after }]));
  const created = addMemoryStore({ name, description: target.description }, [...kept, ...added]);
  setStatus(job.id, "published");
  return created;
}
