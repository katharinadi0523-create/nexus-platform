"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { AGENT_KINDS, AGENT_SOURCE_META, agentSource } from "@/lib/agentos/agent-kinds";
import { askKey, type ApprovalDecision } from "@/components/claw-client/work/work-types";
import { mySecurityStore } from "@/lib/agentos/my-security";
import { APPROVAL_TIMEOUT_MS, detectGroupAsks, enqueueAgentMessage, settleApproval, type GroupApproval } from "./group-approval";
import {
  CURRENT_USER_ID,
  GROUP_AVATAR_COLORS,
  PUBLISHED_AGENTS,
  getPublishedAgent,
  getUser,
  isConnectedAgent,
  publishedAgentKind,
} from "./group-chat-data";

export type GroupPerson = { userId: string; duty: string };
/** 群里的已发布智能体（Claw、多智能体或纳管的）。字段名沿用 clawId，兼容本地旧数据；类型按目录查。 */
export type GroupClaw = { clawId: string; duty: string };

export type GroupMessage = {
  id: string;
  kind: "system" | "user" | "agent";
  /** user：发言人 userId；agent：个人 Claw 为主人 userId，已发布智能体为其 id */
  authorId?: string;
  /** personal：个人 Claw；published：已发布智能体（类型和来源按目录区分） */
  agentType?: "personal" | "published";
  text: string;
  at: number;
  /** 要先征得同意的操作；text 是允许以后的回复 */
  approval?: GroupApproval;
  /** 同一个 Agent 前面还有事没答复，先排队 */
  queued?: boolean;
};

/**
 * 群资料库里的文件。群是“虚拟用户”，文件都在群存储卷里；个人资料库与群之间一律拷贝。
 * source：upload 成员上传；agent 群里的 Agent 产出；personal 从某人的个人资料库拷入（fromUserId 是空间主人）。
 */
export type GroupFile = {
  id: string;
  name: string;
  source: "upload" | "agent" | "personal";
  /** 操作者展示名：上传人 / 产出的 Agent / 执行拷贝的人或其 Claw */
  by: string;
  fromUserId?: string;
  at: number;
};

export type ChatGroup = {
  id: string;
  name: string;
  avatarColor: string;
  ownerId: string;
  people: GroupPerson[];
  claws: GroupClaw[];
  messages: GroupMessage[];
  files?: GroupFile[];
  /** 点过“允许本对话”的操作，按 Agent 记 */
  allowed?: string[];
  /** 示例群的脚本版本；只有版本变化时才用新脚本刷新一次，之后用户的改动保留。 */
  seedVersion?: number;
  updatedAt: number;
};

export type MentionTarget =
  | { type: "person"; userId: string }
  | { type: "personal-claw"; userId: string }
  | { type: "published-agent"; agentId: string };

type CreateInput = { name: string; people: GroupPerson[]; claws: GroupClaw[] };

type GroupChatValue = {
  groups: ChatGroup[];
  getGroup: (id: string | null | undefined) => ChatGroup | undefined;
  createGroup: (input: CreateInput) => string;
  sendMessage: (groupId: string, text: string, mentions: MentionTarget[]) => void;
  decideApproval: (groupId: string, messageId: string, decision: ApprovalDecision) => void;
  addFile: (groupId: string, file: Omit<GroupFile, "id" | "at">) => void;
  renameFile: (groupId: string, fileId: string, name: string) => void;
  removeFile: (groupId: string, fileId: string) => void;
  renameGroup: (groupId: string, name: string) => void;
  setAvatarColor: (groupId: string, color: string) => void;
  updateDuty: (groupId: string, userId: string, duty: string) => void;
  updateClawDuty: (groupId: string, clawId: string, duty: string) => void;
  addMembers: (groupId: string, people: GroupPerson[], claws: GroupClaw[]) => void;
  removePerson: (groupId: string, userId: string) => void;
  removeClaw: (groupId: string, clawId: string) => void;
  transferOwner: (groupId: string, userId: string) => void;
  leaveGroup: (groupId: string) => void;
  dissolveGroup: (groupId: string) => void;
};

const STORAGE_KEY = "claw-client:group-chats:v2";
const GroupChatContext = createContext<GroupChatValue | null>(null);

function uid(prefix: string) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

export function userName(userId: string) {
  return getUser(userId)?.name ?? "未知成员";
}

export function agentName(agentId: string) {
  return getPublishedAgent(agentId)?.name ?? "已发布智能体";
}

function agentNamesWithKind(ids: string[]) {
  return ids
    .map((id) => {
      const kind = publishedAgentKind(id);
      return `${agentName(id)}（${AGENT_SOURCE_META[agentSource(kind)].label} · ${AGENT_KINDS[kind].label}）`;
    })
    .join("、");
}

/** 是否在要个人资料库里的东西（群资料库不算）。原型用关键词粗判。 */
function asksForPersonalSpace(text: string) {
  const rest = text.replace(/群资料库|群工作空间/g, "");
  return /个人资料库|我的资料库|个人工作空间|个人空间|工作空间|我的文件|你主人/.test(rest);
}

/** 从消息里取文件名：《》「」里的内容，取不到用默认名。 */
function pickFileName(text: string) {
  const hit = text.match(/[《「]([^》」]{1,40})[》」]/);
  return hit ? hit[1] : "Q4 投放预算.xlsx";
}

export function personalClawName(userId: string) {
  const name = userName(userId);
  return /[A-Za-z0-9]$/.test(name) ? `${name} 的 Claw` : `${name}的 Claw`;
}

function joinNames(ids: string[]) {
  return ids.map(userName).join("、");
}

function systemMessage(text: string): GroupMessage {
  return { id: uid("msg"), kind: "system", text, at: Date.now() };
}

const SEED_CLAW = PUBLISHED_AGENTS.find((agent) => agent.kind === "claw" && agent.name === "市场洞察") ?? PUBLISHED_AGENTS.find((agent) => agent.kind === "claw");
const SEED_MULTI =
  PUBLISHED_AGENTS.find((agent) => agent.kind === "multi" && agent.name === "情报融合多智能体") ?? PUBLISHED_AGENTS.find((agent) => agent.kind === "multi");
const SEED_CONNECTED = PUBLISHED_AGENTS.find((agent) => agent.id === "a2a-supplier");
const SEED_GROUP_ID = "group-seed-brand";
const SEED_VERSION = 5;

/**
 * 示例群：三个人 + 一个没开通 Claw 的人 + 一个已发布 Claw + 一个已发布多智能体 + 一个纳管智能体，
 * 演示人和 Agent 的分工协作、文件来源、以及“只有主人本人发起，个人 Claw 才拷主人个人资料库”的软约束。
 */
function seedGroups(): ChatGroup[] {
  const now = Date.now();
  const me = MY_NAME();
  const clawLabel = SEED_CLAW?.name ?? "市场洞察";
  const multiLabel = SEED_MULTI?.name ?? "情报融合多智能体";
  const connectedLabel = SEED_CONNECTED?.name ?? "供应商询价智能体";
  const t = (minutesAgo: number) => now - minutesAgo * 60000;
  const people: GroupPerson[] = [
    { userId: "u-leiyanyan", duty: "负责活动整体节奏" },
    { userId: CURRENT_USER_ID, duty: "负责投放素材" },
    { userId: "u-zhaoshijie", duty: "负责竞品与舆情" },
    { userId: "u-zhoutianye", duty: "负责渠道对接" },
  ];
  const agentMsg = (id: string, at: number, authorId: string, agentType: "personal" | "published", text: string): GroupMessage => ({ id, kind: "agent", agentType, authorId, text, at });
  const userMsg = (id: string, at: number, authorId: string, text: string): GroupMessage => ({ id, kind: "user", authorId, text, at });
  const messages: GroupMessage[] = [
    { id: "seed-1", kind: "system", text: `雷艳艳 创建了群，邀请 ${me}、赵士杰、周天野 加入；雷艳艳、${me}、赵士杰 的个人 Claw 随本人一起进群；添加了已发布智能体：${agentNamesWithKind([SEED_CLAW, SEED_MULTI, SEED_CONNECTED].flatMap((agent) => (agent ? [agent.id] : [])))}`, at: t(1500) },
    userMsg("seed-2", t(1498), "u-leiyanyan", "大家好，Q4 品牌活动 11 月 20 日上线，这个群用来对齐素材、投放和复盘。活动排期表我传到群资料库了。"),
    userMsg("seed-3", t(1495), "u-leiyanyan", "@雷艳艳的 Claw 把我个人资料库里的《上季度投放复盘.pdf》拷进群，大家先看看上次踩过的坑。"),
    agentMsg("seed-4", t(1494), "u-leiyanyan", "personal", "好的，已从你的个人资料库拷贝「上季度投放复盘.pdf」到群资料库。要点：信息流素材第 3 天起点击率衰减明显，建议每 3 天换一次主图。"),
    userMsg("seed-5", t(1440), "u-leiyanyan", `@${me}的 Claw 帮我把上周三版投放素材的点击率整理成一张对比表。`),
    agentMsg("seed-6", t(1438), CURRENT_USER_ID, "personal", "已整理完三版素材的点击率对比：第二版在 18–24 岁人群点击率 4.6%，比另外两版高 1.2 个百分点；第三版在 30 岁以上人群更好。对比表已放进群资料库。"),
    userMsg("seed-7", t(1380), "u-zhaoshijie", `@${clawLabel} 看下竞品这两周在小红书和抖音的声量，跟我们比怎么样？`),
    {
      ...agentMsg("seed-8", t(1376), SEED_CLAW?.id ?? "", "published", "两周对比：竞品 A 声量 +38%，主打“联名限定”话题；我们 −5%，讨论集中在价格。年轻人群里竞品 A 的种草笔记是我们的 2.3 倍。《竞品声量周报.pdf》已放进群资料库。"),
      approval: {
        asks: [{ category: "network", question: "允许访问“social-data.example.com”？", action: "访问 social-data.example.com" }],
        askedBy: "u-zhaoshijie",
        status: "allowed",
        expiresAt: t(1376) + APPROVAL_TIMEOUT_MS,
        deniedText: "",
      },
    },
    userMsg("seed-9", t(1300), "u-zhoutianye", "渠道那边说 18–24 岁人群的预算还能再加 20%。结合上面两份结论，第二版素材是不是可以加投？"),
    userMsg("seed-10", t(1296), "u-zhaoshijie", "@雷艳艳的 Claw 把雷艳艳个人资料库里的《Q4 投放预算.xlsx》也拿过来吧，算一下加投后的账。"),
    agentMsg("seed-11", t(1295), "u-leiyanyan", "personal", "这件事需要 雷艳艳 本人发起：我只在主人本人要求时，才会把主人个人资料库里的内容拷进群。@雷艳艳 如果同意，请你本人在群里 @我 说一声。"),
    userMsg("seed-12", t(1290), "u-leiyanyan", "我来。@雷艳艳的 Claw 把《Q4 投放预算.xlsx》拷进群。"),
    agentMsg("seed-13", t(1289), "u-leiyanyan", "personal", "好的，已从你的个人资料库拷贝「Q4 投放预算.xlsx」到群资料库（拷贝，不是引用：之后改个人资料库里的原文件不会影响群里这份）。"),
    userMsg("seed-14", t(1280), "u-leiyanyan", `@${multiLabel} 把素材点击率、竞品声量和投放预算三份材料合起来，给一个加投建议。`),
    agentMsg("seed-15", t(1270), SEED_MULTI?.id ?? "", "published", "研判结论：\n1. 第二版素材在 18–24 岁人群加投 20%，预计点击量 +26%，预算仍在 Q4 总额内；\n2. 借鉴竞品“限定”话题，第二版加一条限时福利文案；\n3. 按复盘经验每 3 天换主图，需要再准备 2 个延展版本。\n完整报告《加投建议-研判报告.docx》已放进群资料库。"),
    userMsg("seed-16", t(1200), CURRENT_USER_ID, "收到，我按建议出第二版素材的 2 个延展版本和限时福利文案，周四前放到群里。"),
    userMsg("seed-17", t(1195), "u-zhoutianye", "我这边同步渠道，周三前把加投排期确认下来。"),
    ...(SEED_CONNECTED
      ? [
          userMsg("seed-19", t(1194), "u-zhoutianye", `@${connectedLabel} 线下物料也要跟着加：易拉宝 60 个、宣传折页 5000 份，帮我问下三家供应商的报价和交期。`),
          agentMsg("seed-20", t(1192), SEED_CONNECTED.id, "published", "三家都回复了：\n1. 供应商甲：含税 1.86 万元，5 天交货；\n2. 供应商乙：含税 1.72 万元，8 天交货；\n3. 供应商丙：含税 1.95 万元，4 天交货。\n《物料询价汇总.xlsx》已放进群资料库。"),
        ]
      : []),
    userMsg("seed-18", t(1190), "u-leiyanyan", "好，就这么定：第二版加投 20%，周五一起复盘。"),
  ];
  const files: GroupFile[] = [
    { id: "seed-file-0", name: "Q4 活动排期.docx", source: "upload", by: "雷艳艳", at: t(1498) },
    { id: "seed-file-2", name: "上季度投放复盘.pdf", source: "personal", by: "雷艳艳的 Claw", fromUserId: "u-leiyanyan", at: t(1494) },
    { id: "seed-file-1", name: "三版素材点击率对比.xlsx", source: "agent", by: `${me}的 Claw`, at: t(1438) },
    { id: "seed-file-3", name: "竞品声量周报.pdf", source: "agent", by: clawLabel, at: t(1376) },
    { id: "seed-file-4", name: "Q4 投放预算.xlsx", source: "personal", by: "雷艳艳的 Claw", fromUserId: "u-leiyanyan", at: t(1289) },
    { id: "seed-file-5", name: "加投建议-研判报告.docx", source: "agent", by: multiLabel, at: t(1270) },
    ...(SEED_CONNECTED ? [{ id: "seed-file-6", name: "物料询价汇总.xlsx", source: "agent" as const, by: connectedLabel, at: t(1192) }] : []),
  ];
  return [
    {
      id: SEED_GROUP_ID,
      name: "Q4 品牌活动群",
      avatarColor: GROUP_AVATAR_COLORS[1],
      ownerId: "u-leiyanyan",
      people,
      claws: [
        ...(SEED_CLAW ? [{ clawId: SEED_CLAW.id, duty: "做竞品与市场声量分析" }] : []),
        ...(SEED_MULTI ? [{ clawId: SEED_MULTI.id, duty: "汇总多源材料，出结构化研判" }] : []),
        ...(SEED_CONNECTED ? [{ clawId: SEED_CONNECTED.id, duty: "向供应商询价，汇总报价和交期" }] : []),
      ],
      messages,
      files,
      seedVersion: SEED_VERSION,
      updatedAt: t(1190),
    },
  ];
}

/** 旧存档里的示例群：示例消息和示例文件换成最新脚本，保留用户自己发的内容。 */
function refreshSeed(stored: ChatGroup[]): ChatGroup[] {
  const seed = seedGroups()[0];
  return stored.map((group) => {
    if (group.id !== SEED_GROUP_ID || group.seedVersion === SEED_VERSION) return group;
    const isSeed = (id: string) => id.startsWith("seed-");
    const people = [...group.people, ...seed.people.filter((p) => !group.people.some((item) => item.userId === p.userId))];
    const claws = [...group.claws, ...seed.claws.filter((c) => !group.claws.some((item) => item.clawId === c.clawId))];
    return {
      ...group,
      people,
      claws,
      seedVersion: SEED_VERSION,
      messages: [...seed.messages, ...group.messages.filter((m) => !isSeed(m.id))],
      files: [...(seed.files ?? []), ...(group.files ?? []).filter((f) => !isSeed(f.id))],
    };
  });
}

function MY_NAME() {
  return userName(CURRENT_USER_ID);
}

function readStored(): ChatGroup[] | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return null;
    // 兼容旧存档：files 可能缺失；旧的已发布 Claw id 仍按目录解析。
    return refreshSeed((parsed as ChatGroup[]).map((group) => ({ ...group, claws: group.claws ?? [], files: group.files ?? [] })));
  } catch {
    return null;
  }
}

export function GroupChatProvider({ children }: { children: ReactNode }) {
  const [groups, setGroups] = useState<ChatGroup[]>(seedGroups);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    // 首屏和服务端一致地先渲染示例数据，挂载后再读本地存档，避免水合不一致。
    const timer = window.setTimeout(() => {
      const stored = readStored();
      if (stored) setGroups(stored);
      setHydrated(true);
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(groups));
    } catch {
      // 无痕窗口等场景写不进去，只在本次页面里生效。
    }
  }, [groups, hydrated]);

  const patch = useCallback((groupId: string, fn: (group: ChatGroup) => ChatGroup | null) => {
    setGroups((current) =>
      current.flatMap((group) => {
        if (group.id !== groupId) return [group];
        const next = fn(group);
        return next ? [{ ...next, updatedAt: Date.now() }] : [];
      }),
    );
  }, []);

  // 满 3 分钟没人答复的，自动拒绝。
  const waiting = groups.some((group) => group.messages.some((item) => item.approval?.status === "waiting"));
  useEffect(() => {
    if (!waiting) return;
    const timer = window.setInterval(() => {
      setGroups((current) =>
        current.map((group) => {
          const overdue = group.messages.find((item) => item.approval?.status === "waiting" && !item.queued && item.approval.expiresAt <= Date.now());
          return overdue ? settleApproval(group, overdue.id, "expired") : group;
        }),
      );
    }, 1000);
    return () => window.clearInterval(timer);
  }, [waiting]);

  const append = (group: ChatGroup, ...messages: GroupMessage[]) => ({ ...group, messages: [...group.messages, ...messages] });

  const value = useMemo<GroupChatValue>(
    () => ({
      groups,
      getGroup: (id) => groups.find((group) => group.id === id),
      createGroup: ({ name, people, claws }) => {
        const id = uid("group");
        const others = people.filter((item) => item.userId !== CURRENT_USER_ID).map((item) => item.userId);
        const withClaw = people.filter((item) => getUser(item.userId)?.hasClaw).map((item) => item.userId);
        const lines = [
          `${MY_NAME()} 创建了群${others.length ? `，邀请 ${joinNames(others)} 加入` : ""}`,
          withClaw.length ? `${joinNames(withClaw)} 的个人 Claw 随本人一起进群` : "",
          claws.length ? `添加了已发布智能体：${agentNamesWithKind(claws.map((item) => item.clawId))}` : "",
        ].filter(Boolean);
        const messages: GroupMessage[] = [systemMessage(lines.join("；"))];
        if (getUser(CURRENT_USER_ID)?.hasClaw) {
          messages.push({
            id: uid("msg"),
            kind: "agent",
            agentType: "personal",
            authorId: CURRENT_USER_ID,
            text: `欢迎来到「${name}」，有需要我帮忙的地方随时 @我。`,
            at: Date.now(),
          });
        }
        const group: ChatGroup = {
          id,
          name,
          avatarColor: GROUP_AVATAR_COLORS[0],
          ownerId: CURRENT_USER_ID,
          people,
          claws,
          messages,
          updatedAt: Date.now(),
        };
        setGroups((current) => [group, ...current]);
        return id;
      },
      sendMessage: (groupId, text, mentions) => {
        const userMessage: GroupMessage = { id: uid("msg"), kind: "user", authorId: CURRENT_USER_ID, text, at: Date.now() };
        patch(groupId, (group) => append(group, userMessage));
        const agents = mentions.filter((item) => item.type !== "person");
        const wantsPersonal = asksForPersonalSpace(text);
        const needs = wantsPersonal ? null : detectGroupAsks(text);
        /** 需要问的先停下来，前面有没答复的就排队。 */
        const speak = (group: ChatGroup, reply: GroupMessage) => {
          const allowed = group.allowed ?? [];
          const mine = reply.agentType === "personal" && reply.authorId === CURRENT_USER_ID;
          const skip = !needs || (mine && mySecurityStore.get().group.approvalMode === "full") || needs.asks.every((ask) => allowed.includes(`${reply.authorId}|${askKey(ask)}`));
          const approval: GroupApproval | undefined = skip
            ? undefined
            : { ...needs, askedBy: CURRENT_USER_ID, status: "waiting", expiresAt: 0, deniedText: "这一步我跳过了，其他部分用群资料库里的资料接着做。" };
          return append(group, enqueueAgentMessage(group, { ...reply, approval }));
        };
        agents.forEach((target, index) => {
          window.setTimeout(() => {
            const base = { id: uid("msg"), kind: "agent" as const, at: Date.now() };
            if (target.type === "published-agent") {
              const multi = getPublishedAgent(target.agentId)?.kind === "multi";
              const reply: GroupMessage = {
                ...base,
                agentType: "published",
                authorId: target.agentId,
                text: wantsPersonal
                  ? "我是已发布智能体，在群里只使用群资料库，拿不到任何成员的个人资料库。需要的话，请文件主人本人把文件拷进群资料库，或让他本人 @ 自己的 Claw 拷进来。"
                  : isConnectedAgent(target.agentId)
                    ? "收到。我在平台外运行，只用你发来的内容和群资料库里的资料处理，结果会放进群资料库。"
                    : multi
                      ? "收到。我会按自己的编排分工协作处理，只读写群资料库，产物放进群资料库。"
                      : "收到。我会用自己的配置，基于群资料库里的资料处理这个请求，产物会放进群资料库。",
              };
              patch(groupId, (group) => speak(group, reply));
              return;
            }
            if (target.type !== "personal-claw") return;
            const ownerId = target.userId;
            const isOwner = ownerId === CURRENT_USER_ID;
            if (wantsPersonal && !isOwner) {
              // 软约束：只有主人本人发起，个人 Claw 才会把主人个人资料库的内容放进群。
              const reply: GroupMessage = {
                ...base,
                agentType: "personal",
                authorId: ownerId,
                text: `这件事需要 ${userName(ownerId)} 本人发起：我只在主人本人要求时，才会把主人个人资料库里的内容拷进群。@${userName(ownerId)} 如果同意，请你本人在群里 @我 说一声。`,
              };
              patch(groupId, (group) => append(group, reply));
              return;
            }
            if (wantsPersonal && isOwner) {
              const name = pickFileName(text);
              const file: GroupFile = { id: uid("file"), name, source: "personal", by: personalClawName(ownerId), fromUserId: ownerId, at: Date.now() };
              const reply: GroupMessage = {
                ...base,
                agentType: "personal",
                authorId: ownerId,
                text: `好的，已从你的个人资料库拷贝「${name}」到群资料库（拷贝，不是引用：之后改个人资料库里的原文件不会影响群里这份）。`,
              };
              patch(groupId, (group) => append({ ...group, files: [...(group.files ?? []), file] }, reply));
              return;
            }
            const reply: GroupMessage = { ...base, agentType: "personal", authorId: ownerId, text: "收到，我来处理。完成后结论发在群里，产物放进群资料库。" };
            patch(groupId, (group) => speak(group, reply));
          }, 900 + index * 500);
        });
      },
      decideApproval: (groupId, messageId, decision) =>
        patch(groupId, (group) => {
          const message = group.messages.find((item) => item.id === messageId);
          const next = settleApproval(group, messageId, decision === "deny" ? "denied" : "allowed");
          if (decision !== "session" || !message?.approval) return next;
          const keys = message.approval.asks.map((ask) => `${message.authorId}|${askKey(ask)}`);
          return { ...next, allowed: Array.from(new Set([...(next.allowed ?? []), ...keys])) };
        }),
      addFile: (groupId, file) =>
        patch(groupId, (group) => ({ ...group, files: [...(group.files ?? []), { ...file, id: uid("file"), at: Date.now() }] })),
      renameFile: (groupId, fileId, name) =>
        patch(groupId, (group) => ({ ...group, files: (group.files ?? []).map((file) => (file.id === fileId ? { ...file, name, at: Date.now() } : file)) })),
      removeFile: (groupId, fileId) =>
        patch(groupId, (group) => ({ ...group, files: (group.files ?? []).filter((file) => file.id !== fileId) })),
      renameGroup: (groupId, name) =>
        patch(groupId, (group) => append({ ...group, name }, systemMessage(`${MY_NAME()} 把群名改为「${name}」`))),
      setAvatarColor: (groupId, color) => patch(groupId, (group) => ({ ...group, avatarColor: color })),
      updateDuty: (groupId, userId, duty) =>
        patch(groupId, (group) => ({ ...group, people: group.people.map((item) => (item.userId === userId ? { ...item, duty } : item)) })),
      updateClawDuty: (groupId, clawId, duty) =>
        patch(groupId, (group) => ({ ...group, claws: group.claws.map((item) => (item.clawId === clawId ? { ...item, duty } : item)) })),
      addMembers: (groupId, people, claws) =>
        patch(groupId, (group) => {
          const newPeople = people.filter((item) => !group.people.some((p) => p.userId === item.userId));
          const newClaws = claws.filter((item) => !group.claws.some((c) => c.clawId === item.clawId));
          if (!newPeople.length && !newClaws.length) return group;
          const parts = [
            newPeople.length ? `${MY_NAME()} 邀请 ${joinNames(newPeople.map((item) => item.userId))} 加入` : "",
            newClaws.length ? `添加了已发布智能体：${agentNamesWithKind(newClaws.map((item) => item.clawId))}` : "",
          ].filter(Boolean);
          return append({ ...group, people: [...group.people, ...newPeople], claws: [...group.claws, ...newClaws] }, systemMessage(parts.join("；")));
        }),
      removePerson: (groupId, userId) =>
        patch(groupId, (group) =>
          append({ ...group, people: group.people.filter((item) => item.userId !== userId) }, systemMessage(`${MY_NAME()} 将 ${userName(userId)} 移出群聊，其个人 Claw 一并退出`)),
        ),
      removeClaw: (groupId, clawId) =>
        patch(groupId, (group) =>
          append({ ...group, claws: group.claws.filter((item) => item.clawId !== clawId) }, systemMessage(`${MY_NAME()} 将 ${agentName(clawId)} 移出群聊`)),
        ),
      transferOwner: (groupId, userId) =>
        patch(groupId, (group) => append({ ...group, ownerId: userId }, systemMessage(`${MY_NAME()} 将群主转给 ${userName(userId)}`))),
      leaveGroup: (groupId) => patch(groupId, () => null),
      dissolveGroup: (groupId) => patch(groupId, () => null),
    }),
    [groups, patch],
  );

  return <GroupChatContext.Provider value={value}>{children}</GroupChatContext.Provider>;
}

export function useGroupChats() {
  const value = useContext(GroupChatContext);
  if (!value) throw new Error("useGroupChats must be used inside GroupChatProvider");
  return value;
}
