"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import {
  CURRENT_USER_ID,
  GROUP_AVATAR_COLORS,
  PUBLISHED_CLAWS,
  getUser,
} from "./group-chat-data";

export type GroupPerson = { userId: string; duty: string };
export type GroupClaw = { clawId: string; duty: string };

export type GroupMessage = {
  id: string;
  kind: "system" | "user" | "agent";
  /** user：发言人 userId；agent：个人 Claw 为主人 userId，已发布 Claw 为 clawId */
  authorId?: string;
  agentType?: "personal" | "published";
  text: string;
  at: number;
};

export type GroupFile = { id: string; name: string; source: "upload" | "agent" | "personal"; by: string; at: number };

export type ChatGroup = {
  id: string;
  name: string;
  avatarColor: string;
  ownerId: string;
  people: GroupPerson[];
  claws: GroupClaw[];
  messages: GroupMessage[];
  files?: GroupFile[];
  updatedAt: number;
};

export type MentionTarget =
  | { type: "person"; userId: string }
  | { type: "personal-claw"; userId: string }
  | { type: "published-claw"; clawId: string };

type CreateInput = { name: string; people: GroupPerson[]; claws: GroupClaw[] };

type GroupChatValue = {
  groups: ChatGroup[];
  getGroup: (id: string | null | undefined) => ChatGroup | undefined;
  createGroup: (input: CreateInput) => string;
  sendMessage: (groupId: string, text: string, mentions: MentionTarget[]) => void;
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

const STORAGE_KEY = "claw-client:group-chats:v1";
const GroupChatContext = createContext<GroupChatValue | null>(null);

function uid(prefix: string) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

export function userName(userId: string) {
  return getUser(userId)?.name ?? "未知成员";
}

export function clawName(clawId: string) {
  return PUBLISHED_CLAWS.find((claw) => claw.id === clawId)?.name ?? "已发布 Claw";
}

export function personalClawName(userId: string) {
  return `${userName(userId)}的 Claw`;
}

function joinNames(ids: string[]) {
  return ids.map(userName).join("、");
}

function systemMessage(text: string): GroupMessage {
  return { id: uid("msg"), kind: "system", text, at: Date.now() };
}

function seedGroups(): ChatGroup[] {
  const now = Date.now();
  const people: GroupPerson[] = [
    { userId: "u-linzhou", duty: "负责活动整体节奏" },
    { userId: CURRENT_USER_ID, duty: "负责投放素材" },
    { userId: "u-zhouhe", duty: "" },
  ];
  return [
    {
      id: "group-seed-brand",
      name: "Q4 品牌活动群",
      avatarColor: GROUP_AVATAR_COLORS[1],
      ownerId: "u-linzhou",
      people,
      claws: PUBLISHED_CLAWS[1] ? [{ clawId: PUBLISHED_CLAWS[1].id, duty: "做竞品与市场声量分析" }] : [],
      messages: [
        { id: "seed-1", kind: "system", text: `林舟 创建了群，邀请 ${MY_NAME()}、周禾 加入；各位的个人 Claw 随本人一起进群`, at: now - 86400000 },
        { id: "seed-2", kind: "user", authorId: "u-linzhou", text: `@${MY_NAME()}的 Claw 帮我把上周三版投放素材的点击率整理成一张对比表。`, at: now - 86000000 },
        { id: "seed-3", kind: "agent", agentType: "personal", authorId: CURRENT_USER_ID, text: "已整理完三版素材的点击率对比，第二版在 18–24 岁人群表现最好。对比表已放进群工作空间。", at: now - 85900000 },
      ],
      files: [{ id: "seed-file-1", name: "三版素材点击率对比.xlsx", source: "agent", by: `${MY_NAME()}的 Claw`, at: now - 85900000 }],
      updatedAt: now - 85900000,
    },
  ];
}

function MY_NAME() {
  return userName(CURRENT_USER_ID);
}

function readStored(): ChatGroup[] | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as ChatGroup[]) : null;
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
          claws.length ? `添加了已发布 Claw：${claws.map((item) => clawName(item.clawId)).join("、")}` : "",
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
        agents.forEach((target, index) => {
          window.setTimeout(() => {
            const reply: GroupMessage =
              target.type === "published-claw"
                ? { id: uid("msg"), kind: "agent", agentType: "published", authorId: target.clawId, text: `收到。我会用自己的配置，基于群工作空间里的资料处理这个请求，产物会放进群工作空间。（原型演示）`, at: Date.now() }
                : { id: uid("msg"), kind: "agent", agentType: "personal", authorId: target.type === "personal-claw" ? target.userId : "", text: `收到，我来处理。完成后结论发在群里，产物放进群工作空间。（原型演示）`, at: Date.now() };
            patch(groupId, (group) => append(group, reply));
          }, 900 + index * 500);
        });
      },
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
            newClaws.length ? `添加了已发布 Claw：${newClaws.map((item) => clawName(item.clawId)).join("、")}` : "",
          ].filter(Boolean);
          return append({ ...group, people: [...group.people, ...newPeople], claws: [...group.claws, ...newClaws] }, systemMessage(parts.join("；")));
        }),
      removePerson: (groupId, userId) =>
        patch(groupId, (group) =>
          append({ ...group, people: group.people.filter((item) => item.userId !== userId) }, systemMessage(`${MY_NAME()} 将 ${userName(userId)} 移出群聊，其个人 Claw 一并退出`)),
        ),
      removeClaw: (groupId, clawId) =>
        patch(groupId, (group) =>
          append({ ...group, claws: group.claws.filter((item) => item.clawId !== clawId) }, systemMessage(`${MY_NAME()} 将 ${clawName(clawId)} 移出群聊`)),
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
