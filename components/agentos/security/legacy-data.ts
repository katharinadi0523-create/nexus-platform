export interface ProtectionTask {
  id: string;
  name: string;
  taskId: string;
  status: "enabled" | "disabled";
  protectedObjectCount: number;
  protectionCategories: ("policy" | "lexicon")[];
  creator: string;
  updateTime: string;
  enableStatus: boolean;
}

export const INITIAL_PROTECTION_TASKS: ProtectionTask[] = [
  {
    id: "1",
    name: "科研智能体内容合规检测",
    taskId: "task-research-compliance-001",
    status: "enabled",
    protectedObjectCount: 6,
    protectionCategories: ["policy", "lexicon"],
    creator: "雷艳艳",
    updateTime: "2026-01-28 14:32:15",
    enableStatus: true,
  },
  {
    id: "2",
    name: "医疗问答敏感信息过滤",
    taskId: "task-medical-filter-002",
    status: "enabled",
    protectedObjectCount: 12,
    protectionCategories: ["policy"],
    creator: "赵士杰",
    updateTime: "2026-01-28 10:15:42",
    enableStatus: true,
  },
  {
    id: "3",
    name: "金融客服风险内容拦截",
    taskId: "task-finance-risk-003",
    status: "disabled",
    protectedObjectCount: 19,
    protectionCategories: ["policy", "lexicon"],
    creator: "周天野",
    updateTime: "2026-01-27 16:45:30",
    enableStatus: false,
  },
  {
    id: "4",
    name: "教育平台内容安全防护",
    taskId: "task-education-safety-004",
    status: "enabled",
    protectedObjectCount: 4,
    protectionCategories: ["policy"],
    creator: "Rowan",
    updateTime: "2026-01-27 09:20:18",
    enableStatus: true,
  },
  {
    id: "5",
    name: "通用大模型提示词攻击防护",
    taskId: "task-prompt-injection-005",
    status: "enabled",
    protectedObjectCount: 9,
    protectionCategories: ["policy", "lexicon"],
    creator: "管理员1",
    updateTime: "2026-01-26 18:55:22",
    enableStatus: true,
  },
  {
    id: "6",
    name: "法律咨询内容合规检测",
    taskId: "task-legal-compliance-006",
    status: "enabled",
    protectedObjectCount: 10,
    protectionCategories: ["policy"],
    creator: "刘浩然",
    updateTime: "2026-01-25 11:30:45",
    enableStatus: true,
  },
  {
    id: "7",
    name: "社交媒体内容审核任务",
    taskId: "task-social-moderation-007",
    status: "enabled",
    protectedObjectCount: 8,
    protectionCategories: ["policy"],
    creator: "陈雨桐",
    updateTime: "2026-01-24 15:12:33",
    enableStatus: true,
  },
  {
    id: "8",
    name: "技术文档敏感信息脱敏",
    taskId: "task-tech-desensitize-008",
    status: "enabled",
    protectedObjectCount: 15,
    protectionCategories: ["policy", "lexicon"],
    creator: "吴工程师",
    updateTime: "2026-01-23 13:45:10",
    enableStatus: true,
  },
  {
    id: "9",
    name: "客户服务对话安全监控",
    taskId: "task-customer-service-009",
    status: "enabled",
    protectedObjectCount: 22,
    protectionCategories: ["policy"],
    creator: "孙佳怡",
    updateTime: "2026-01-22 16:41:24",
    enableStatus: true,
  },
  {
    id: "10",
    name: "企业内部知识库访问控制",
    taskId: "task-internal-kb-010",
    status: "disabled",
    protectedObjectCount: 7,
    protectionCategories: ["policy", "lexicon"],
    creator: "张明轩",
    updateTime: "2026-01-21 14:20:18",
    enableStatus: false,
  },
  {
    id: "gf-protection",
    name: "GF专属防护",
    taskId: "task-gf-exclusive-001",
    status: "enabled",
    protectedObjectCount: 8,
    protectionCategories: ["policy", "lexicon"],
    creator: "管理员1",
    updateTime: "2026-01-29 10:30:00",
    enableStatus: true,
  },
];

export interface KeywordLibrary {
  id: string;
  name: string;
  libraryId: string;
  keywordCount: number;
  applicationStatus: "applied" | "not_applied";
  type: "whitelist" | "blacklist";
  creator: string;
  updateTime: string;
}

export const INITIAL_KEYWORD_LIBRARIES: KeywordLibrary[] = [
  {
    id: "1",
    name: "科研白名单",
    libraryId: "lib-research-whitelist-001",
    keywordCount: 156,
    applicationStatus: "applied",
    type: "whitelist",
    creator: "雷艳艳",
    updateTime: "2026-01-28 14:32:15",
  },
  {
    id: "2",
    name: "医疗白名单",
    libraryId: "lib-medical-whitelist-002",
    keywordCount: 234,
    applicationStatus: "applied",
    type: "whitelist",
    creator: "赵士杰",
    updateTime: "2026-01-28 10:15:42",
  },
  {
    id: "3",
    name: "金融敏感词黑名单",
    libraryId: "lib-finance-blacklist-003",
    keywordCount: 89,
    applicationStatus: "applied",
    type: "blacklist",
    creator: "周天野",
    updateTime: "2026-01-27 16:45:30",
  },
  {
    id: "4",
    name: "教育领域白名单",
    libraryId: "lib-education-whitelist-004",
    keywordCount: 312,
    applicationStatus: "applied",
    type: "whitelist",
    creator: "Rowan",
    updateTime: "2026-01-27 09:20:18",
  },
  {
    id: "5",
    name: "政治敏感词黑名单",
    libraryId: "lib-politics-blacklist-005",
    keywordCount: 67,
    applicationStatus: "applied",
    type: "blacklist",
    creator: "管理员1",
    updateTime: "2026-01-26 18:55:22",
  },
  {
    id: "6",
    name: "法律术语白名单",
    libraryId: "lib-legal-whitelist-006",
    keywordCount: 198,
    applicationStatus: "not_applied",
    type: "whitelist",
    creator: "刘浩然",
    updateTime: "2026-01-25 11:30:45",
  },
  {
    id: "7",
    name: "社交媒体违规词黑名单",
    libraryId: "lib-social-blacklist-007",
    keywordCount: 145,
    applicationStatus: "applied",
    type: "blacklist",
    creator: "陈雨桐",
    updateTime: "2026-01-24 15:12:33",
  },
  {
    id: "8",
    name: "技术术语白名单",
    libraryId: "lib-tech-whitelist-008",
    keywordCount: 267,
    applicationStatus: "applied",
    type: "whitelist",
    creator: "吴工程师",
    updateTime: "2026-01-23 13:45:10",
  },
  {
    id: "9",
    name: "GFJG",
    libraryId: "lib-5w8wvkd5",
    keywordCount: 1,
    applicationStatus: "not_applied",
    type: "whitelist",
    creator: "管理员1",
    updateTime: "2026-01-27 21:26:50",
  },
  {
    id: "10",
    name: "微博黑名单",
    libraryId: "lib-dymameub",
    keywordCount: 1,
    applicationStatus: "not_applied",
    type: "blacklist",
    creator: "管理员1",
    updateTime: "2026-01-27 21:26:20",
  },
];
