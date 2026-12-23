export interface LocalAgentSession {
  id: string;
  title: string;
  turns: number;
  updatedAt: string;
}

/** 本人电脑上的一个 Agent。 */
export interface LocalAgent {
  id: string;
  /** 本人起的名字，用 @ 找它时靠这个，不能重名 */
  name: string;
  framework: string;
  frameworkVersion: string;
  /** 允许它读写的目录，在那台电脑的配置文件里改 */
  workspaces: string[];
  confirmPolicy: string;
  sessions: LocalAgentSession[];
}

/** 本人的一台电脑，上面可以有多个 Agent。 */
export interface MyDevice {
  id: string;
  name: string;
  nodeName: string;
  bridgeVersion: string;
  online: boolean;
  lastSeen: string;
  agents: LocalAgent[];
}

export const MY_DEVICES: MyDevice[] = [
  {
    id: "device-macbook",
    name: "MacBook Pro",
    nodeName: "diruonan-macbook",
    bridgeVersion: "1.2.0",
    online: true,
    lastSeen: "2026-12-23 10:02",
    agents: [
      {
        id: "local-code",
        name: "开发助手",
        framework: "dsh",
        frameworkVersion: "0.9.2",
        workspaces: ["~/work/portal"],
        confirmPolicy: "写操作前询问",
        sessions: [
          { id: "ds-1", title: "把门户首页改成两栏", turns: 14, updatedAt: "2026-12-22 19:40" },
          { id: "ds-3", title: "查登录页白屏的原因", turns: 9, updatedAt: "2026-12-19 16:05" },
        ],
      },
      {
        id: "local-doc-writer",
        name: "文档助手",
        framework: "dsh",
        frameworkVersion: "0.9.2",
        workspaces: ["~/work/docs"],
        confirmPolicy: "写操作前询问",
        sessions: [{ id: "ds-2", title: "整理接口文档目录", turns: 6, updatedAt: "2026-12-21 11:18" }],
      },
    ],
  },
  {
    id: "device-mini",
    name: "Mac mini",
    nodeName: "home-mini",
    bridgeVersion: "1.2.0",
    online: false,
    lastSeen: "2026-12-22 23:16",
    agents: [
      {
        id: "local-archiver",
        name: "归档助手",
        framework: "dsh",
        frameworkVersion: "0.9.1",
        workspaces: ["~/archive"],
        confirmPolicy: "全部询问",
        sessions: [{ id: "ds-4", title: "归档 2025 年的标书", turns: 5, updatedAt: "2026-12-22 22:58" }],
      },
    ],
  },
];
