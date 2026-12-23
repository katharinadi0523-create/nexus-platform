import type {
  MemoryActor,
  MemoryItem,
  MemoryMount,
  MemoryOperation,
  MemoryStore,
  MemoryVersion,
} from "./memory-stores";

type VersionSeed = [operation: MemoryOperation, content: string | null, actor: MemoryActor, createdAt: string];

/** 一条记忆和它的历史，版本从旧到新写。 */
interface MemorySeed {
  id: string;
  path: string;
  history: VersionSeed[];
  /** 已擦除内容的版本序号 */
  redacted?: { index: number; by: string; at: string };
}

const user = (name: string): MemoryActor => ({ type: "user", name });
const agent = (name: string, session: string): MemoryActor => ({ type: "agent", name, session });
const dream = (name: string): MemoryActor => ({ type: "dream", name });

function mount(agentId: string, access: MemoryMount["access"], instructions: string, updatedAt: string): MemoryMount {
  return { agentId, access, instructions, updatedAt };
}

function buildStore(
  base: Omit<MemoryStore, "memories" | "versions" | "updatedAt">,
  seeds: MemorySeed[]
): MemoryStore {
  const memories: MemoryItem[] = [];
  const versions: MemoryVersion[] = [];
  for (const seed of seeds) {
    seed.history.forEach(([operation, content, actor, createdAt], index) => {
      const redacted = seed.redacted?.index === index ? { by: seed.redacted.by, at: seed.redacted.at } : undefined;
      versions.push({
        id: `memver-${seed.id}-${index + 1}`,
        memoryId: seed.id,
        operation,
        path: seed.path,
        content: redacted ? null : content,
        actor,
        createdAt,
        redacted,
      });
    });
    const [operation, content] = seed.history[seed.history.length - 1];
    if (operation !== "deleted" && content !== null) memories.push({ id: seed.id, path: seed.path, content });
  }
  versions.sort((a, b) => b.createdAt.localeCompare(a.createdAt) || b.id.localeCompare(a.id));
  return { ...base, memories, versions, updatedAt: versions[0]?.createdAt ?? base.createdAt };
}

export const MEMORY_STORE_SEEDS: MemoryStore[] = [
  buildStore(
    {
      id: "store-ops-runbook",
      name: "运维处置经验",
      description: "告警处置步骤、误报特征和系统之间的依赖关系。处理告警前先查这里。",
      kind: "shared",
      creator: "邸若楠",
      createdAt: "2026-12-02 10:12",
      mounts: [
        mount("claw-ops-watch", "read_write", "收到告警先按系统名查处置步骤。处置完成后，把新的根因和有效步骤写回对应文件。", "2026-12-18 09:20"),
        mount("cli-deploy", "read_only", "部署前查看目标系统的依赖关系和变更窗口。", "2026-12-19 11:05"),
        mount("api-ticket", "read_only", "按误报特征判断工单优先级。", "2026-12-22 18:42"),
      ],
    },
    [
      {
        id: "mem-ops-index",
        path: "/INDEX.md",
        history: [
          ["created", "# 运维处置经验\n\n- 处置步骤：/处置步骤\n- 误报特征：/误报特征.md", user("邸若楠"), "2026-12-02 10:12"],
          [
            "modified",
            "# 运维处置经验\n\n- 处置步骤：/处置步骤，按系统分文件\n- 误报特征：/误报特征.md\n- 系统依赖：/系统/依赖关系.md",
            dream("告警处置经验沉淀"),
            "2026-12-20 02:10",
          ],
        ],
      },
      {
        id: "mem-ops-gateway",
        path: "/处置步骤/网关超时.md",
        history: [
          ["created", "# 网关超时\n\n1. 查看上游服务的响应时间。\n2. 重启网关实例。", user("邸若楠"), "2026-12-02 10:30"],
          [
            "modified",
            "# 网关超时\n\n1. 查看上游服务的响应时间。\n2. 确认连接池是否占满。\n3. 占满时先扩容连接池，再观察 5 分钟。\n4. 仍未恢复才重启网关实例。",
            agent("运维值守 Claw", "网关超时告警处置"),
            "2026-12-15 21:46",
          ],
          [
            "modified",
            "# 网关超时\n\n1. 查看上游服务的响应时间。\n2. 确认连接池是否占满。\n3. 占满时先扩容连接池，再观察 5 分钟。\n4. 仍未恢复才重启网关实例，重启前通知值班群。\n\n最近一次：12 月 22 日，根因是报表服务慢查询占满连接。",
            agent("运维值守 Claw", "晚高峰网关抖动"),
            "2026-12-22 20:18",
          ],
        ],
      },
      {
        id: "mem-ops-disk",
        path: "/处置步骤/磁盘告警.md",
        history: [
          [
            "created",
            "# 磁盘告警\n\n1. 用量超过 85% 先清理 7 天前的归档日志。\n2. 数据库所在磁盘不清理，直接申请扩容。",
            user("周天野"),
            "2026-12-05 14:22",
          ],
        ],
      },
      {
        id: "mem-ops-false",
        path: "/误报特征.md",
        history: [
          ["created", "# 误报特征\n\n- 每天 02:00 备份期间，磁盘 IO 告警可以忽略。", agent("运维值守 Claw", "凌晨 IO 告警排查"), "2026-12-08 02:24"],
          [
            "modified",
            "# 误报特征\n\n- 每天 02:00 到 02:40 备份期间，磁盘 IO 告警可以忽略。\n- 新节点加入集群的前 10 分钟，心跳告警可以忽略。",
            dream("告警处置经验沉淀"),
            "2026-12-20 02:10",
          ],
        ],
      },
      {
        id: "mem-ops-deps",
        path: "/系统/依赖关系.md",
        history: [
          ["created", null, user("周天野"), "2026-12-06 16:02"],
          [
            "modified",
            "# 依赖关系\n\n- 报表服务依赖运维工单库，只读。\n- 网关依赖统一认证，认证不可用时全部请求返回 401。\n- 变更窗口：每周二、周四 22:00 到 24:00。",
            user("邸若楠"),
            "2026-12-06 16:30",
          ],
        ],
        redacted: { index: 0, by: "邸若楠", at: "2026-12-06 16:34" },
      },
      {
        id: "mem-ops-temp",
        path: "/临时/12月巡检安排.md",
        history: [
          ["created", "# 12 月巡检安排\n\n- 12 月 10 日：机房巡检。\n- 12 月 12 日：备份恢复演练。", user("周天野"), "2026-12-09 09:15"],
          ["deleted", null, user("周天野"), "2026-12-13 10:00"],
        ],
      },
    ]
  ),
  buildStore(
    {
      id: "store-customer-bureau",
      name: "某局项目记忆",
      description: "某局项目的决策链、关键承诺和沟通注意事项。写方案、回客户问题前先查。",
      kind: "shared",
      creator: "赵士杰",
      createdAt: "2026-12-04 09:18",
      mounts: [
        mount("hosted-tender", "read_write", "审查标书时核对客户事实。发现承诺时间有变化就更新对应文件。", "2026-12-20 10:20"),
        mount("claw-office-assist", "read_only", "起草给客户的通知前，查看沟通注意事项。", "2026-12-21 09:40"),
      ],
    },
    [
      {
        id: "mem-customer-chain",
        path: "/客户/决策链.md",
        history: [
          [
            "created",
            "# 决策链\n\n- 王主任决定业务方向和推进节奏。\n- 李工负责技术路线和验收。",
            user("赵士杰"),
            "2026-12-04 09:30",
          ],
          [
            "modified",
            "# 决策链\n\n- 王主任决定业务方向和推进节奏。\n- 李工负责技术路线、安全合规和验收。\n- 采购由综合处统一走流程，提前两周提交材料。",
            agent("标书审查 Agent", "标书商务条款核对"),
            "2026-12-17 15:12",
          ],
        ],
      },
      {
        id: "mem-customer-promise",
        path: "/项目/时间承诺.md",
        history: [
          ["created", "# 时间承诺\n\n- 试点最好在 12 月底完成。", user("赵士杰"), "2026-12-04 09:42"],
          [
            "modified",
            "# 时间承诺\n\n- 试点最晚 2027 年 1 月 15 日完成。\n- 首轮环境检查在 12 月 30 日前完成。",
            agent("标书审查 Agent", "试点计划对齐"),
            "2026-12-19 18:42",
          ],
        ],
      },
      {
        id: "mem-customer-talk",
        path: "/沟通注意事项.md",
        history: [
          [
            "created",
            "# 沟通注意事项\n\n- 先讲私有化部署和可回滚，再讲功能。\n- 不用公网模型的案例作为主要证据。",
            user("赵士杰"),
            "2026-12-08 11:20",
          ],
        ],
      },
    ]
  ),
  buildStore(
    {
      id: "store-sales-playbook",
      name: "售前方法",
      description: "方案结构、预算检查和常见异议的应对方法，适合写方案和售前复盘时使用。",
      kind: "shared",
      creator: "陈雨桐",
      createdAt: "2026-11-20 16:05",
      mounts: [mount("claw-sales-pilot", "read_only", "陪练时按这里的方法点评，不要自己增加打法。", "2026-12-12 17:42")],
    },
    [
      {
        id: "mem-sales-outline",
        path: "/方案/五要素.md",
        history: [
          [
            "created",
            "# 方案五要素\n\n现状、建设目标、总体架构、实施路径、安全合规。每一部分都要给出客户证据。",
            user("陈雨桐"),
            "2026-11-20 16:20",
          ],
        ],
      },
      {
        id: "mem-sales-budget",
        path: "/方案/预算检查清单.md",
        history: [
          [
            "created",
            "# 预算检查清单\n\n1. 核对财政口径和采购边界。\n2. 软件、服务和资源费用分别列示。\n3. 扩容项单列，不计入本期总价。",
            user("陈雨桐"),
            "2026-11-26 11:04",
          ],
        ],
      },
      {
        id: "mem-sales-objection",
        path: "/异议处理.md",
        history: [
          [
            "created",
            "# 异议处理\n\n- 担心数据出域：说明部署位置和访问审计。\n- 担心替换成本：先给并行运行方案。",
            dream("售前复盘沉淀"),
            "2026-12-12 18:12",
          ],
        ],
      },
    ]
  ),
  buildStore(
    {
      id: "store-claw-native",
      name: "科研 Claw 自带记忆",
      description: "科研 Claw 在任务中积累的检索和写作经验，不含调用者的个人信息。",
      kind: "builtin",
      creator: "系统",
      createdAt: "2026-11-12 10:00",
      mounts: [mount("claw-scientific-research", "read_write", "记录可复用的检索和写作方法，不记录调用者个人信息。", "2026-11-12 10:00")],
    },
    [
      {
        id: "mem-native-search",
        path: "/方法/文献检索.md",
        history: [
          ["created", "# 文献检索\n\n- 先用综述确定关键词，再查近三年的论文。", agent("科研 Claw", "材料综述检索"), "2026-11-18 14:08"],
          [
            "modified",
            "# 文献检索\n\n- 先用综述确定关键词，再查近三年的论文。\n- 同一结论至少找两个独立来源。\n- 预印本单独标注。",
            agent("科研 Claw", "实验方案对比"),
            "2026-12-21 10:24",
          ],
        ],
      },
      {
        id: "mem-native-cite",
        path: "/方法/引用检查.md",
        history: [
          ["created", "# 引用检查\n\n- 输出前核对作者、年份和链接是否能打开。", agent("科研 Claw", "开题报告起草"), "2026-12-01 16:40"],
        ],
      },
    ]
  ),
  buildStore(
    {
      id: "store-bid-special",
      name: "投标专项（一期）",
      description: "一期投标期间的资料要求和评审意见，项目结束后保留查阅。",
      kind: "shared",
      creator: "赵士杰",
      createdAt: "2026-10-09 14:30",
      archivedAt: "2026-12-01 09:00",
      mounts: [],
    },
    [
      {
        id: "mem-bid-review",
        path: "/评审意见.md",
        history: [
          ["created", "# 评审意见\n\n- 技术方案需要补充容灾说明。\n- 人员资质附件要按岗位排序。", user("赵士杰"), "2026-10-28 17:35"],
        ],
      },
    ]
  ),
];
