"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { useRouter } from "next/navigation";
import {
  INITIAL_AUTOMATION_TASKS,
  CLAW_CLIENT_BROWSER_DEMO_SESSION,
  CLAW_CLIENT_BROWSER_AUTH_DEMO_SESSION,
  CLAW_CLIENT_PROCESS_DEMO_SESSIONS,
  MY_CLAW_SESSIONS,
  RESEARCH_CLAW_ID,
  RESEARCH_SESSION_ID,
  type AutomationTask,
  type MyClawSessionListItem,
} from "@/lib/mock/my-claw";
import { CLAW_CLIENT_CLARIFY_SESSIONS } from "@/lib/mock/my-claw/clarify-demo";

const RESEARCH_SUMMON_IDS = new Set([
  RESEARCH_CLAW_ID,
  "research-claw-main",
  "ra-hypothesis",
  "ra-literature",
  "ra-viz",
  "ra-paper",
  "ra-review",
]);

interface MyClawContextValue {
  sessions: MyClawSessionListItem[];
  activeSessionId: string | null;
  summonedAgentIds: string[];
  selectedAgentId: string | null;
  /** Plaza favorite overrides; survives summon → chat → plaza navigation. */
  favoriteOverrides: Record<string, boolean>;
  /** Automation tasks shared with sidebar tree. */
  automationTasks: AutomationTask[];
  setActiveSession: (sessionId: string | null) => void;
  createSession: (title?: string) => string;
  pinSession: (sessionId: string, pinned?: boolean) => void;
  renameSession: (sessionId: string, title: string) => void;
  deleteSession: (sessionId: string) => void;
  summonAgent: (agentId: string) => void;
  dismissAgent: (agentId: string) => void;
  setSelectedAgentId: (agentId: string | null) => void;
  syncSummonedAgents: (agentIds: string[]) => void;
  setAgentFavorite: (agentId: string, favorite: boolean) => void;
  setAutomationTasks: (tasks: AutomationTask[]) => void;
  upsertAutomationTask: (task: AutomationTask) => void;
  deleteAutomationTask: (taskId: string) => void;
  toggleAutomationTask: (taskId: string, enabled: boolean) => void;
}

const MyClawContext = createContext<MyClawContextValue | null>(null);

export function MyClawProvider({
  children,
  navigationBasePath = "/my-claw",
}: {
  children: ReactNode;
  /** Keeps personal-Claw actions inside the selected product shape. */
  navigationBasePath?: "/my-claw" | "/claw-client";
}) {
  const router = useRouter();
  const chatHref = useCallback(
    (sessionId?: string) => {
      if (navigationBasePath === "/claw-client") {
        return sessionId
          ? `/claw-client?sessionId=${encodeURIComponent(sessionId)}`
          : "/claw-client";
      }
      return sessionId
        ? `/my-claw/chat?sessionId=${encodeURIComponent(sessionId)}`
        : "/my-claw/chat";
    },
    [navigationBasePath],
  );
  const [sessions, setSessions] = useState<MyClawSessionListItem[]>(() =>
    [
      ...(navigationBasePath === "/claw-client"
        ? [
            // 演示会话置顶展示：执行过程演示最前，其后任务与多智能体。
            CLAW_CLIENT_BROWSER_DEMO_SESSION,
            CLAW_CLIENT_BROWSER_AUTH_DEMO_SESSION,
            ...CLAW_CLIENT_PROCESS_DEMO_SESSIONS,
            ...MY_CLAW_SESSIONS.filter(
              (session) => session.id === "task-research-001",
            ),
            ...CLAW_CLIENT_CLARIFY_SESSIONS,
            ...MY_CLAW_SESSIONS.filter(
              (session) => session.id !== "task-research-001",
            ),
          ]
        : MY_CLAW_SESSIONS),
    ].map((session) => ({ ...session }))
  );
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [summonedAgentIds, setSummonedAgentIds] = useState<string[]>([
    "prd-writer",
    "ui-designer",
  ]);
  const [selectedAgentId, setSelectedAgentId] = useState<string | null>(null);
  const [favoriteOverrides, setFavoriteOverrides] = useState<
    Record<string, boolean>
  >({});
  const [automationTasks, setAutomationTasksState] = useState<AutomationTask[]>(
    () => INITIAL_AUTOMATION_TASKS.map((task) => ({ ...task }))
  );

  const setActiveSession = useCallback((sessionId: string | null) => {
    setActiveSessionId(sessionId);
  }, []);

  const createSession = useCallback((title?: string) => {
    const id = `session-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
    const conversationTitle = title?.trim() || "新对话";
    setSessions((prev) => [
      {
        id,
        title: conversationTitle,
        kind: "blank",
        pinned: false,
        updatedAt: new Date().toISOString(),
        preview: "",
      },
      ...prev,
    ]);
    setActiveSessionId(id);
    return id;
  }, []);

  const setAutomationTasks = useCallback((tasks: AutomationTask[]) => {
    setAutomationTasksState(tasks.map((task) => ({ ...task })));
  }, []);

  const upsertAutomationTask = useCallback((task: AutomationTask) => {
    setAutomationTasksState((prev) => {
      const index = prev.findIndex((item) => item.id === task.id);
      if (index === -1) return [task, ...prev];
      const next = [...prev];
      next[index] = { ...task };
      return next;
    });
  }, []);

  const deleteAutomationTask = useCallback((taskId: string) => {
    setAutomationTasksState((prev) => prev.filter((task) => task.id !== taskId));
  }, []);

  const toggleAutomationTask = useCallback(
    (taskId: string, enabled: boolean) => {
      setAutomationTasksState((prev) =>
        prev.map((task) =>
          task.id === taskId
            ? {
                ...task,
                enabled,
                disabled_by: enabled ? undefined : "user",
              }
            : task
        )
      );
    },
    []
  );

  const pinSession = useCallback((sessionId: string, pinned?: boolean) => {
    setSessions((prev) =>
      prev.map((session) =>
        session.id === sessionId
          ? {
              ...session,
              pinned: pinned ?? !session.pinned,
              updatedAt: new Date().toISOString(),
            }
          : session
      )
    );
  }, []);

  const renameSession = useCallback((sessionId: string, title: string) => {
    const nextTitle = title.trim();
    if (!nextTitle) return;

    setSessions((prev) =>
      prev.map((session) =>
        session.id === sessionId
          ? {
              ...session,
              title: nextTitle,
              updatedAt: new Date().toISOString(),
            }
          : session
      )
    );
  }, []);

  const deleteSession = useCallback((sessionId: string) => {
    setSessions((prev) => prev.filter((session) => session.id !== sessionId));
    setActiveSessionId((current) => (current === sessionId ? null : current));
  }, []);

  const summonAgent = useCallback(
    (agentId: string) => {
      setSummonedAgentIds((prev) =>
        prev.includes(agentId) ? prev : [...prev, agentId]
      );
      setSelectedAgentId(agentId);

      // Research claw (and sub-agents) activate/create the research session.
      if (RESEARCH_SUMMON_IDS.has(agentId) || agentId === RESEARCH_CLAW_ID) {
        setSessions((prev) => {
          const exists = prev.some(
            (session) => session.id === RESEARCH_SESSION_ID
          );
          if (exists) {
            return prev.map((session) =>
              session.id === RESEARCH_SESSION_ID
                ? {
                    ...session,
                    kind: "research_multi_agent",
                    updatedAt: new Date().toISOString(),
                  }
                : session
            );
          }
          return [
            {
              id: RESEARCH_SESSION_ID,
              title: "科研多智能体协作",
              kind: "research_multi_agent" as const,
              pinned: true,
              updatedAt: new Date().toISOString(),
              preview: "多智能体科研协作会话",
            },
            ...prev,
          ];
        });
        setActiveSessionId(RESEARCH_SESSION_ID);
        router.push(chatHref(RESEARCH_SESSION_ID));
        return;
      }

      // Non-research agents: summon into chat (blank / current draft host).
      router.push(chatHref());
    },
    [chatHref, router]
  );

  const dismissAgent = useCallback((agentId: string) => {
    setSummonedAgentIds((prev) => prev.filter((id) => id !== agentId));
    setSelectedAgentId((current) => (current === agentId ? null : current));
  }, []);

  const syncSummonedAgents = useCallback((agentIds: string[]) => {
    setSummonedAgentIds((prev) => {
      const next = new Set(prev);
      for (const id of agentIds) next.add(id);
      return Array.from(next);
    });
  }, []);

  const setAgentFavorite = useCallback(
    (agentId: string, favorite: boolean) => {
      setFavoriteOverrides((prev) => ({ ...prev, [agentId]: favorite }));
    },
    []
  );

  const value = useMemo<MyClawContextValue>(
    () => ({
      sessions,
      activeSessionId,
      summonedAgentIds,
      selectedAgentId,
      favoriteOverrides,
      automationTasks,
      setActiveSession,
      createSession,
      pinSession,
      renameSession,
      deleteSession,
      summonAgent,
      dismissAgent,
      setSelectedAgentId,
      syncSummonedAgents,
      setAgentFavorite,
      setAutomationTasks,
      upsertAutomationTask,
      deleteAutomationTask,
      toggleAutomationTask,
    }),
    [
      sessions,
      activeSessionId,
      summonedAgentIds,
      selectedAgentId,
      favoriteOverrides,
      automationTasks,
      setActiveSession,
      createSession,
      pinSession,
      renameSession,
      deleteSession,
      summonAgent,
      dismissAgent,
      syncSummonedAgents,
      setAgentFavorite,
      setAutomationTasks,
      upsertAutomationTask,
      deleteAutomationTask,
      toggleAutomationTask,
    ]
  );

  return (
    <MyClawContext.Provider value={value}>{children}</MyClawContext.Provider>
  );
}

export function useMyClaw(): MyClawContextValue {
  const context = useContext(MyClawContext);
  if (!context) {
    throw new Error("useMyClaw must be used within MyClawProvider");
  }
  return context;
}
