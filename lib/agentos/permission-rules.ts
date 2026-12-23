export type PermissionAction = "allow" | "ask" | "deny";

export type ApprovalMode = "default" | "full";

export type PermissionCategoryKey = "file" | "command" | "tool" | "network";

export type FileOperation = "read" | "write" | "delete";

export interface FileFolderRule {
  id: string;
  path: string;
  read: PermissionAction;
  write: PermissionAction;
  delete: PermissionAction;
}

export interface FileTypeRule {
  id: string;
  extension: string;
  read: PermissionAction;
  write: PermissionAction;
  delete: PermissionAction;
}

export interface BuiltinCommandRuleDef {
  id: string;
  name: string;
  description: string;
  example: string;
  defaultAction: PermissionAction;
}

export interface CustomCommandRule {
  id: string;
  pattern: string;
  action: PermissionAction;
}

export interface BuiltinToolRuleDef {
  id: string;
  name: string;
  description: string;
  defaultAction: PermissionAction;
}

export interface FilePolicy {
  enabled: boolean;
  folders: FileFolderRule[];
  fileTypes: FileTypeRule[];
}

export interface CommandPolicy {
  enabled: boolean;
  builtinActions: Record<string, PermissionAction>;
  customCommands: CustomCommandRule[];
}

export interface ToolPolicy {
  enabled: boolean;
  actions: Record<string, PermissionAction>;
}

export interface NetworkPolicy {
  enabled: boolean;
  mode: PermissionAction;
  allowList: string[];
  denyList: string[];
}

export interface PermissionConfig {
  approvalMode: ApprovalMode;
  file: FilePolicy;
  command: CommandPolicy;
  tool: ToolPolicy;
  network: NetworkPolicy;
}

export const PERMISSION_ACTIONS: readonly { value: PermissionAction; label: string }[] = [
  { value: "allow", label: "默认允许" },
  { value: "ask", label: "默认询问" },
  { value: "deny", label: "默认拒绝" },
];

export const PERMISSION_ACTION_LABEL: Record<PermissionAction, string> = {
  allow: "默认允许",
  ask: "默认询问",
  deny: "默认拒绝",
};

export const ACTION_STRICTNESS: Record<PermissionAction, number> = {
  allow: 1,
  ask: 2,
  deny: 3,
};

export const APPROVAL_MODE_OPTIONS: readonly {
  value: ApprovalMode;
  title: string;
  description: string;
}[] = [
  {
    value: "default",
    title: "默认审批",
    description: "按文件、命令、工具、网络四类安全规则执行检查与审批",
  },
  {
    value: "full",
    title: "完整的访问权限",
    description: "直接放行工具调用，下方四类安全设置不生效",
  },
];

export const APPROVAL_MODE_LABEL: Record<ApprovalMode, string> = {
  default: "默认审批",
  full: "完整的访问权限",
};

export const PERMISSION_CATEGORIES: readonly {
  key: PermissionCategoryKey;
  label: string;
  description: string;
}[] = [
  { key: "file", label: "文件", description: "控制文件夹路径和文件扩展名的读、写、删权限" },
  { key: "command", label: "命令", description: "按内置风险特征和自定义命令前缀拦截或询问" },
  { key: "tool", label: "工具", description: "控制自动化任务及常规工具操作的审批策略" },
  { key: "network", label: "网络", description: "控制外网访问模式及放行、拒绝域名和 IP 名单" },
];

export const FILE_OPERATIONS: readonly { key: FileOperation; label: string }[] = [
  { key: "read", label: "读" },
  { key: "write", label: "写" },
  { key: "delete", label: "删" },
];

export const NETWORK_MODE_OPTIONS: readonly {
  value: PermissionAction;
  title: string;
  description: string;
}[] = [
  {
    value: "allow",
    title: "访问默认允许",
    description: "默认允许外网请求，可通过拒绝名单屏蔽指定域名或 IP",
  },
  {
    value: "ask",
    title: "访问默认询问",
    description: "外网请求前需要审批，可分别配置放行名单和拒绝名单",
  },
  {
    value: "deny",
    title: "访问默认拒绝",
    description: "默认拒绝全部外网请求，仅放行名单内的目标可访问",
  },
];

export const FILE_SYSTEM_PATHS_COUNT = 17;

export const BUILTIN_COMMAND_RULES: readonly BuiltinCommandRuleDef[] = [
  {
    id: "system-config",
    name: "改动系统配置",
    description: "修改系统内核、网络或系统服务全局配置",
    example: "sysctl -w net.ipv4.ip_forward=1",
    defaultAction: "deny",
  },
  {
    id: "expand-permissions",
    name: "扩大文件权限",
    description: "放宽目录或文件访问权限、修改属主",
    example: "chmod -R a+rwx /目录",
    defaultAction: "deny",
  },
  {
    id: "hidden-execution",
    name: "执行隐藏内容",
    description: "对编码或混淆后的文本解码并交由解释器执行",
    example: "base64 -d | sh",
    defaultAction: "deny",
  },
  {
    id: "non-http-fetch",
    name: "通过非网页协议取数",
    description: "通过 file、ftp、gopher 等非 HTTP 协议读取或外传数据",
    example: "curl file:///etc/passwd",
    defaultAction: "deny",
  },
  {
    id: "protected-network-target",
    name: "访问受保护的网络目标",
    description: "访问实例元数据或受保护的管理接口地址",
    example: "curl http://169.254.169.254/latest/meta-data",
    defaultAction: "deny",
  },
  {
    id: "credential-access",
    name: "越权获取凭据",
    description: "读取进程环境变量、密钥存储或敏感凭据文件",
    example: "cat /proc/123/environ",
    defaultAction: "deny",
  },
  {
    id: "special-arg-separator",
    name: "特殊参数分隔",
    description: "使用异常参数分隔写法绕过命令前缀匹配",
    example: "env --split-string=\"sh -c id\"",
    defaultAction: "deny",
  },
  {
    id: "invisible-control-chars",
    name: "不可见控制字符",
    description: "命令行包含终端转义或不可见控制字符",
    example: "printf '\\x1b[2J' | sh",
    defaultAction: "deny",
  },
  {
    id: "special-whitespace",
    name: "特殊空白字符",
    description: "使用非标准空白字符伪装参数边界",
    example: "sh -c $'echo\\u00a0ok'",
    defaultAction: "deny",
  },
  {
    id: "jq-syscall-pattern",
    name: "jq 系统调用特征",
    description: "在 jq 表达式中读取运行环境或触发异常调用特征",
    example: "jq -n 'env | to_entries'",
    defaultAction: "deny",
  },
  {
    id: "jq-load-file",
    name: "jq 加载文件",
    description: "通过 jq 命令行参数直接加载外部文件或模块",
    example: "jq --slurpfile f /etc/hosts .",
    defaultAction: "deny",
  },
  {
    id: "zsh-specific-ops",
    name: "Zsh 专用操作",
    description: "调用 Zsh 扩展模块或特有内置能力执行系统操作",
    example: "zsh -c 'zmodload zsh/net/tcp'",
    defaultAction: "deny",
  },
  {
    id: "move-or-overwrite",
    name: "移动或覆盖原件",
    description: "移动目录文件或直接覆盖已有文件",
    example: "mv 新版.xlsx /project/周报.xlsx",
    defaultAction: "ask",
  },
  {
    id: "toggle-task-service",
    name: "启停任务服务",
    description: "启动、重启或停止后台任务与常驻服务",
    example: "systemctl restart worker.service",
    defaultAction: "ask",
  },
  {
    id: "terminate-other-jobs",
    name: "终止其他作业",
    description: "向运行中的其他进程或作业发送终止信号",
    example: "kill 1234",
    defaultAction: "ask",
  },
  {
    id: "delete-file",
    name: "删除文件",
    description: "命中 rm 时再核对范围",
    example: "rm /workspace/tmp/report.tmp",
    defaultAction: "allow",
  },
];

export const BUILTIN_TOOL_RULES: readonly BuiltinToolRuleDef[] = [
  {
    id: "automation-task",
    name: "创建或修改自动化任务",
    description: "新建、调整或启停定时任务、触发器及后台自动化流程",
    defaultAction: "ask",
  },
  {
    id: "general-operations",
    name: "其他一般操作",
    description: "除自动化任务外的常规工具调用与连接器操作",
    defaultAction: "allow",
  },
];

function createDefaultBuiltinCommandActions(): Record<string, PermissionAction> {
  return Object.fromEntries(BUILTIN_COMMAND_RULES.map((rule) => [rule.id, rule.defaultAction]));
}

function createDefaultToolActions(): Record<string, PermissionAction> {
  return Object.fromEntries(BUILTIN_TOOL_RULES.map((rule) => [rule.id, rule.defaultAction]));
}

export const DEFAULT_PERMISSION_CONFIG: PermissionConfig = {
  approvalMode: "default",
  file: {
    enabled: true,
    folders: [],
    fileTypes: [],
  },
  command: {
    enabled: true,
    builtinActions: createDefaultBuiltinCommandActions(),
    customCommands: [],
  },
  tool: {
    enabled: true,
    actions: createDefaultToolActions(),
  },
  network: {
    enabled: true,
    mode: "allow",
    allowList: [],
    denyList: [],
  },
};

export function clonePermissionConfig(config: PermissionConfig): PermissionConfig {
  return {
    approvalMode: config.approvalMode,
    file: {
      enabled: config.file.enabled,
      folders: config.file.folders.map((item) => ({ ...item })),
      fileTypes: config.file.fileTypes.map((item) => ({ ...item })),
    },
    command: {
      enabled: config.command.enabled,
      builtinActions: { ...config.command.builtinActions },
      customCommands: config.command.customCommands.map((item) => ({ ...item })),
    },
    tool: {
      enabled: config.tool.enabled,
      actions: { ...config.tool.actions },
    },
    network: {
      enabled: config.network.enabled,
      mode: config.network.mode,
      allowList: [...config.network.allowList],
      denyList: [...config.network.denyList],
    },
  };
}

export function isActionLooser(candidate: PermissionAction, inherited?: PermissionAction): boolean {
  if (!inherited) return false;
  return ACTION_STRICTNESS[candidate] < ACTION_STRICTNESS[inherited];
}

export function inheritedActionHint(inherited: PermissionAction): string {
  return `上级已设为${PERMISSION_ACTION_LABEL[inherited]}`;
}

export function normalizeFolderPath(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed.length > 1 && trimmed.endsWith("/")) {
    return trimmed.slice(0, -1);
  }
  return trimmed;
}

export function validateFolderPath(raw: string, existingPaths: string[]): string | null {
  const normalized = normalizeFolderPath(raw);
  if (!normalized) return "请输入文件夹路径";
  if (!normalized.startsWith("/") && !normalized.startsWith("~/") && !normalized.startsWith("./")) {
    return "路径需以 /、~/ 或 ./ 开头";
  }
  if (/\s/.test(normalized)) return "路径不能包含空格";
  if (existingPaths.some((item) => normalizeFolderPath(item) === normalized)) {
    return "该路径已存在";
  }
  return null;
}

export function normalizeExtension(raw: string): string {
  const trimmed = raw.trim().toLowerCase();
  if (!trimmed) return "";
  return trimmed.startsWith(".") ? trimmed : `.${trimmed}`;
}

export function validateExtension(raw: string, existingExtensions: string[]): string | null {
  const normalized = normalizeExtension(raw);
  if (!normalized || normalized === ".") return "请输入文件扩展名，例如 .env";
  if (!/^\.[a-z0-9][a-z0-9._-]{0,19}$/.test(normalized)) {
    return "扩展名仅支持字母、数字、点、横线或下划线";
  }
  if (existingExtensions.some((item) => normalizeExtension(item) === normalized)) {
    return "该文件类型已存在";
  }
  return null;
}

export function normalizeCustomCommandPattern(raw: string): string {
  return raw.trim().replace(/\s+/g, " ");
}

export function validateCustomCommandPattern(raw: string, existingPatterns: string[]): string | null {
  const normalized = normalizeCustomCommandPattern(raw);
  if (!normalized) return "请输入命令模式，例如 git push";
  if (/[;|&`$<>]/.test(normalized)) return "不支持管道或命令分隔符";
  const tokens = normalized.split(" ");
  if (tokens[0] === "*" && tokens.length > 1) return "首项要写程序名；只写一个 * 表示匹配所有命令";
  for (const token of tokens) {
    if (token.includes("*") && token !== "*") {
      return "* 只能独立匹配单个参数，例如 docker * alpine";
    }
  }
  if (existingPatterns.some((item) => normalizeCustomCommandPattern(item) === normalized)) {
    return "该自定义命令已存在";
  }
  return null;
}

export interface NetworkTargetLineError {
  line: number;
  message: string;
}

export interface ParsedNetworkTargets {
  targets: string[];
  errors: NetworkTargetLineError[];
}

function isValidIpv4(value: string): boolean {
  const parts = value.split(".");
  if (parts.length !== 4) return false;
  return parts.every((part) => {
    if (!/^\d{1,3}$/.test(part)) return false;
    if (part.length > 1 && part.startsWith("0")) return false;
    const num = Number(part);
    return num >= 0 && num <= 255;
  });
}

function isValidIpv6(value: string): boolean {
  if (!value.includes(":")) return false;
  if (!/^[0-9a-f:]+$/.test(value)) return false;
  const doubleColons = value.split("::").length - 1;
  if (doubleColons > 1) return false;
  const groups = value.split(":").filter((g) => g.length > 0);
  if (groups.some((g) => g.length > 4)) return false;
  if (doubleColons === 0) return groups.length === 8;
  return groups.length < 8;
}

function isValidDomain(value: string): boolean {
  if (value.length > 253) return false;
  return /^([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/.test(value);
}

export function parseNetworkTargetLines(
  raw: string,
  forbiddenTargets: readonly string[] = []
): ParsedNetworkTargets {
  const lines = raw.split(/\r?\n/);
  const seen = new Set<string>();
  const targets: string[] = [];
  const errors: NetworkTargetLineError[] = [];
  const forbidden = new Set(forbiddenTargets.map((item) => item.trim().toLowerCase()));

  lines.forEach((rawLine, index) => {
    const lineNumber = index + 1;
    const value = rawLine.trim().toLowerCase();
    if (!value) return;

    if (/^[a-z][a-z0-9+.-]*:\/\//.test(value) || /^https?:/.test(value)) {
      errors.push({ line: lineNumber, message: `第 ${lineNumber} 行不能包含协议（如 https://）` });
      return;
    }
    if (/[/?#]/.test(value)) {
      errors.push({ line: lineNumber, message: `第 ${lineNumber} 行不能包含路径或参数` });
      return;
    }
    if (/\s/.test(value)) {
      errors.push({ line: lineNumber, message: `第 ${lineNumber} 行每行只能填写一个域名或 IP` });
      return;
    }
    if (/^\[.*\]/.test(value) || /^[^:]+:\d+$/.test(value)) {
      errors.push({ line: lineNumber, message: `第 ${lineNumber} 行不能包含端口` });
      return;
    }
    if (value.includes(":") && !isValidIpv6(value)) {
      errors.push({ line: lineNumber, message: `第 ${lineNumber} 行不能包含端口或格式不合法` });
      return;
    }
    if (/^\d+(\.\d+)*$/.test(value)) {
      if (!isValidIpv4(value)) {
        errors.push({ line: lineNumber, message: `第 ${lineNumber} 行 IP 地址不合法` });
        return;
      }
    } else if (!value.includes(":") && !isValidDomain(value)) {
      errors.push({ line: lineNumber, message: `第 ${lineNumber} 行域名格式不合法` });
      return;
    }

    if (forbidden.has(value)) {
      errors.push({ line: lineNumber, message: `第 ${lineNumber} 行「${value}」已被上级拒绝，不能放行` });
      return;
    }

    if (!seen.has(value)) {
      seen.add(value);
      targets.push(value);
    }
  });

  return { targets, errors };
}

export function countStricterRules(child: PermissionConfig, parent: PermissionConfig): number {
  if (child.approvalMode === "full") return 0;

  let count = 0;

  if (child.file.enabled) {
    const parentFolders = new Map(
      parent.file.folders.map((folder) => [normalizeFolderPath(folder.path), folder])
    );
    for (const folder of child.file.folders) {
      const parentFolder = parentFolders.get(normalizeFolderPath(folder.path));
      if (!parentFolder) {
        count += 1;
      } else {
        for (const op of FILE_OPERATIONS) {
          if (ACTION_STRICTNESS[folder[op.key]] > ACTION_STRICTNESS[parentFolder[op.key]]) {
            count += 1;
          }
        }
      }
    }

    const parentTypes = new Map(
      parent.file.fileTypes.map((item) => [normalizeExtension(item.extension), item])
    );
    for (const item of child.file.fileTypes) {
      const parentType = parentTypes.get(normalizeExtension(item.extension));
      if (!parentType) {
        count += 1;
      } else {
        for (const op of FILE_OPERATIONS) {
          if (ACTION_STRICTNESS[item[op.key]] > ACTION_STRICTNESS[parentType[op.key]]) {
            count += 1;
          }
        }
      }
    }
  }

  if (child.command.enabled) {
    for (const rule of BUILTIN_COMMAND_RULES) {
      const childAction = child.command.builtinActions[rule.id] ?? rule.defaultAction;
      const parentAction = parent.command.builtinActions[rule.id] ?? rule.defaultAction;
      if (ACTION_STRICTNESS[childAction] > ACTION_STRICTNESS[parentAction]) {
        count += 1;
      }
    }

    const parentCustom = new Map(
      parent.command.customCommands.map((item) => [normalizeCustomCommandPattern(item.pattern), item])
    );
    for (const item of child.command.customCommands) {
      const parentItem = parentCustom.get(normalizeCustomCommandPattern(item.pattern));
      if (!parentItem) {
        if (ACTION_STRICTNESS[item.action] > ACTION_STRICTNESS.ask) {
          count += 1;
        }
      } else if (ACTION_STRICTNESS[item.action] > ACTION_STRICTNESS[parentItem.action]) {
        count += 1;
      }
    }
  }

  if (child.tool.enabled) {
    for (const rule of BUILTIN_TOOL_RULES) {
      const childAction = child.tool.actions[rule.id] ?? rule.defaultAction;
      const parentAction = parent.tool.actions[rule.id] ?? rule.defaultAction;
      if (ACTION_STRICTNESS[childAction] > ACTION_STRICTNESS[parentAction]) {
        count += 1;
      }
    }
  }

  if (child.network.enabled) {
    if (ACTION_STRICTNESS[child.network.mode] > ACTION_STRICTNESS[parent.network.mode]) {
      count += 1;
    }
    const parentDeny = new Set(parent.network.denyList.map((d) => d.toLowerCase()));
    for (const domain of child.network.denyList) {
      if (!parentDeny.has(domain.toLowerCase())) {
        count += 1;
      }
    }
  }

  return count;
}
