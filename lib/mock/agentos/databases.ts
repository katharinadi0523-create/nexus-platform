"use client";

import { createBrowserStore } from "@/lib/agentos/browser-store";
import { formatDateTime } from "@/lib/agentos/format";

export type DatabaseType = "postgresql" | "mysql" | "sqlserver" | "oracle" | "dameng";

export const DATABASE_TYPES: { value: DatabaseType; label: string; port: number }[] = [
  { value: "postgresql", label: "PostgreSQL", port: 5432 },
  { value: "mysql", label: "MySQL", port: 3306 },
  { value: "sqlserver", label: "SQL Server", port: 1433 },
  { value: "oracle", label: "Oracle", port: 1521 },
  { value: "dameng", label: "达梦", port: 5236 },
];

export const DATABASE_TYPE_LABEL: Record<DatabaseType, string> = {
  postgresql: "PostgreSQL",
  mysql: "MySQL",
  sqlserver: "SQL Server",
  oracle: "Oracle",
  dameng: "达梦",
};

export function defaultPort(type: DatabaseType) {
  return DATABASE_TYPES.find((item) => item.value === type)?.port ?? 5432;
}

export interface DatabaseField {
  name: string;
  type: string;
  enabled: boolean;
  label: string;
}

export interface DatabaseTable {
  name: string;
  enabled: boolean;
  fields: DatabaseField[];
}

export interface DatabaseConnection {
  id: string;
  name: string;
  description: string;
  type: DatabaseType;
  host: string;
  port: number;
  databaseName: string;
  credentialId: string;
  creator: string;
  createdAt: string;
  readOnly: true;
  tables: DatabaseTable[];
}

export interface DatabaseInput {
  name: string;
  description: string;
  type: DatabaseType;
  host: string;
  port: number;
  databaseName: string;
  credentialId: string;
}

function field(name: string, type: string, label: string, enabled = true): DatabaseField {
  return { name, type, enabled, label };
}

const INITIAL: DatabaseConnection[] = [
  {
    id: "db-ops",
    name: "运维工单库",
    description: "值班工单、告警和处理记录，供值守 Agent 查询。",
    type: "postgresql",
    host: "pg-ops.internal",
    port: 5432,
    databaseName: "ops_ticket",
    credentialId: "svc-db-ops",
    creator: "邸若楠",
    createdAt: "2026-12-18 10:22",
    readOnly: true,
    tables: [
      {
        name: "tickets",
        enabled: true,
        fields: [
          field("id", "bigint", "工单编号"),
          field("title", "varchar", "工单标题"),
          field("status", "varchar", "处理状态"),
          field("owner", "varchar", "当前处理人"),
          field("updated_at", "timestamp", "最近更新时间"),
        ],
      },
      {
        name: "alerts",
        enabled: true,
        fields: [
          field("id", "bigint", "告警编号"),
          field("level", "varchar", "告警级别"),
          field("message", "text", "告警内容"),
          field("created_at", "timestamp", "发生时间"),
        ],
      },
    ],
  },
  {
    id: "db-office",
    name: "办公流程库",
    description: "请示、采购和报销单据，供办公助理查询进度。",
    type: "mysql",
    host: "mysql-office.internal",
    port: 3306,
    databaseName: "office_flow",
    credentialId: "svc-db-office",
    creator: "雷艳艳",
    createdAt: "2026-12-16 15:08",
    readOnly: true,
    tables: [
      {
        name: "requests",
        enabled: true,
        fields: [
          field("id", "bigint", "单据编号"),
          field("kind", "varchar", "单据类型"),
          field("applicant", "varchar", "申请人"),
          field("status", "varchar", "审批状态"),
        ],
      },
      {
        name: "request_logs",
        enabled: false,
        fields: [
          field("id", "bigint", "记录编号", false),
          field("request_id", "bigint", "所属单据", false),
          field("action", "varchar", "操作", false),
        ],
      },
    ],
  },
  {
    id: "db-research",
    name: "科研项目库",
    description: "课题、实验批次和样本登记。",
    type: "postgresql",
    host: "pg-lab.internal",
    port: 5432,
    databaseName: "research",
    credentialId: "svc-db-shared",
    creator: "雷艳艳",
    createdAt: "2026-12-12 09:40",
    readOnly: true,
    tables: [
      {
        name: "projects",
        enabled: true,
        fields: [
          field("id", "bigint", "课题编号"),
          field("name", "varchar", "课题名称"),
          field("lead", "varchar", "负责人"),
        ],
      },
    ],
  },
  {
    id: "db-finance",
    name: "财务核算库",
    description: "科目余额和凭证摘要，仅开放查询字段。",
    type: "oracle",
    host: "ora-fin.internal",
    port: 1521,
    databaseName: "FINANCE",
    credentialId: "svc-db-finance",
    creator: "赵士杰",
    createdAt: "2026-12-10 11:16",
    readOnly: true,
    tables: [
      {
        name: "GL_BALANCE",
        enabled: true,
        fields: [
          field("ACCOUNT_CODE", "varchar", "科目编码"),
          field("ACCOUNT_NAME", "varchar", "科目名称"),
          field("BALANCE", "number", "期末余额"),
        ],
      },
    ],
  },
  {
    id: "db-hr",
    name: "人事档案库",
    description: "在职人员组织和岗位信息。",
    type: "sqlserver",
    host: "sql-hr.internal",
    port: 1433,
    databaseName: "hr_core",
    credentialId: "svc-db-shared",
    creator: "周天野",
    createdAt: "2026-12-08 14:55",
    readOnly: true,
    tables: [
      {
        name: "employees",
        enabled: true,
        fields: [
          field("emp_id", "varchar", "员工编号"),
          field("name", "nvarchar", "姓名"),
          field("dept", "nvarchar", "部门"),
          field("title", "nvarchar", "岗位"),
        ],
      },
    ],
  },
  {
    id: "db-archive",
    name: "合同归档库",
    description: "已签署合同的目录和关键条款索引。",
    type: "dameng",
    host: "dm-contract.internal",
    port: 5236,
    databaseName: "CONTRACT",
    credentialId: "svc-db-shared",
    creator: "Rowan",
    createdAt: "2026-12-05 17:30",
    readOnly: true,
    tables: [
      {
        name: "CONTRACTS",
        enabled: true,
        fields: [
          field("CONTRACT_NO", "varchar", "合同编号"),
          field("PARTY", "varchar", "对方单位"),
          field("SIGNED_AT", "date", "签署日期"),
        ],
      },
    ],
  },
];

const EMPTY_TABLES: DatabaseTable[] = [
  {
    name: "sample_table",
    enabled: true,
    fields: [
      field("id", "bigint", "编号"),
      field("name", "varchar", "名称"),
      field("updated_at", "timestamp", "更新时间"),
    ],
  },
];

const store = createBrowserStore<DatabaseConnection[]>("agentos.databases.v2", INITIAL);
export const useDatabaseConnections = store.use;

export function findDatabaseConnection(id: string) {
  return store.get().find((item) => item.id === id);
}

const now = () => formatDateTime(Date.now());

export function addDatabaseConnection(input: DatabaseInput, creator: string) {
  const item: DatabaseConnection = {
    id: `db-new-${Date.now().toString(36)}`,
    ...input,
    creator,
    createdAt: now(),
    readOnly: true,
    tables: EMPTY_TABLES.map((table) => ({
      ...table,
      fields: table.fields.map((itemField) => ({ ...itemField })),
    })),
  };
  store.set((records) => [item, ...records]);
  return item;
}

export function updateDatabaseConnection(id: string, input: DatabaseInput) {
  store.set((records) => records.map((item) => (item.id === id ? { ...item, ...input } : item)));
}

export function removeDatabaseConnection(id: string) {
  store.set((records) => records.filter((item) => item.id !== id));
}

export function updateDatabaseTables(id: string, tables: DatabaseTable[]) {
  store.set((records) => records.map((item) => (item.id === id ? { ...item, tables } : item)));
}

export function databaseCreators() {
  return [...new Set(store.get().map((item) => item.creator))];
}
