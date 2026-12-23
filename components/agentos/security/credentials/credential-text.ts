import type { CredentialAuditAction, CredentialUsage } from "@/lib/mock/credential-vault";

export const CREDENTIAL_USAGE_TEXT: Record<CredentialUsage, string> = {
  skill: "Skill",
  connector: "MCP",
  model: "模型",
  database: "数据库",
  agent: "智能体",
};

export const CREDENTIAL_ACTION_TEXT: Record<CredentialAuditAction, string> = {
  use: "使用",
  scrub_hit: "打码",
  domain_block: "拦截域名",
  rotate: "更换",
  scope_change: "改范围",
  test: "检测",
  create: "创建",
};
