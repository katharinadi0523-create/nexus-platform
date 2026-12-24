import { createBrowserStore } from "@/lib/agentos/browser-store";
import { currentTimestamp, CURRENT_USER } from "@/lib/agentos/agent-store";

export type EnvironmentSource = "preset" | "custom" | "self-hosted";
export type OutboundMode = "none" | "limited" | "open";
export type VersionStatus = "building" | "ready" | "failed" | "disabled";
export type ImageStatus = "ready" | "checking" | "pending" | "failed";
export type SandboxStatus = "starting" | "running" | "idle" | "recycled" | "abnormal";

export const ENVIRONMENT_SOURCE_LABEL: Record<EnvironmentSource, string> = {
  preset: "预置",
  custom: "自定义",
  "self-hosted": "自托管",
};

export const OUTBOUND_LABEL: Record<OutboundMode, string> = {
  none: "不能出网",
  limited: "只能访问名单里的域名",
  open: "不限制",
};

export const VERSION_STATUS_LABEL: Record<VersionStatus, string> = {
  building: "构建中",
  ready: "可用",
  failed: "构建失败",
  disabled: "已停用",
};

export const IMAGE_STATUS_LABEL: Record<ImageStatus, string> = {
  ready: "可用",
  checking: "检查中",
  pending: "待审批",
  failed: "检查未通过",
};

export const SANDBOX_STATUS_LABEL: Record<SandboxStatus, string> = {
  starting: "启动中",
  running: "运行中",
  idle: "空闲",
  recycled: "已回收",
  abnormal: "异常",
};

export const SPECS = ["1 核 2 GB", "2 核 4 GB", "4 核 8 GB", "8 核 16 GB"];
export const STORAGES = ["10 GB", "20 GB", "40 GB", "100 GB"];

export interface EnvironmentConfig {
  imageId: string;
  spec: string;
  storage: string;
  /** 每行一个，如 pandas==2.2.3 */
  pythonPackages: string;
  nodePackages: string;
  buildScript: string;
  variables: { key: string; value: string }[];
  /** 构建时能访问的域名，装依赖用 */
  buildDomains: string[];
  outbound: OutboundMode;
  /** 运行时能访问的域名 */
  outboundDomains: string[];
  /** 沙箱拉起多久后到期 */
  lifeHours: number;
}

export interface EnvironmentVersion {
  version: number;
  status: VersionStatus;
  note: string;
  createdAt: string;
  createdBy: string;
  /** 构建用时，秒 */
  buildSeconds?: number;
  failReason?: string;
  config: EnvironmentConfig;
}

export interface EnvironmentRecord {
  id: string;
  name: string;
  description: string;
  source: EnvironmentSource;
  updatedAt: string;
  /** 新的在前。自托管环境没有版本 */
  versions: EnvironmentVersion[];
  /** 自托管环境的连接情况 */
  host?: { connected: boolean; lastSeen?: string; location: string; capacity: number };
}

export interface EnvironmentBinding {
  agentId: string;
  environmentId: string;
  /** latest：跟随最新可用版本 */
  version: number | "latest";
}

export interface EnvironmentImage {
  id: string;
  name: string;
  kind: "platform" | "custom";
  address: string;
  software: string;
  version: string;
  status: ImageStatus;
  credentialId?: string;
  failReason?: string;
  updatedAt: string;
}

/** 按使用人划分：同一个人在同一个环境版本里只有一个沙箱，用到的智能体和会话共用它。 */
export interface SandboxRecord {
  id: string;
  user: string;
  /** 正在进行的会话 */
  sessions: { agentId: string; title: string }[];
  environmentId: string;
  version?: number;
  status: SandboxStatus;
  cpu?: number;
  memory?: number;
  startedAt: string;
  /** 到期后回收，这个人下次使用时重新拉起 */
  expiresAt: string;
  logs: string[];
}

interface EnvironmentState {
  environments: EnvironmentRecord[];
  bindings: EnvironmentBinding[];
  images: EnvironmentImage[];
  sandboxes: SandboxRecord[];
}

export const DEFAULT_CONFIG: EnvironmentConfig = {
  imageId: "img-base",
  spec: SPECS[1],
  storage: STORAGES[1],
  pythonPackages: "",
  nodePackages: "",
  buildScript: "",
  variables: [],
  buildDomains: ["pypi.org", "registry.npmjs.org"],
  outbound: "limited",
  outboundDomains: [],
  lifeHours: 24,
};

const config = (patch: Partial<EnvironmentConfig>): EnvironmentConfig => ({ ...DEFAULT_CONFIG, ...patch });

const ANALYSIS = config({
  imageId: "img-python",
  spec: "4 核 8 GB",
  storage: "40 GB",
  pythonPackages: "pandas==2.2.3\nopenpyxl==3.1.5\nscikit-learn==1.5.2",
  outboundDomains: ["data.example.com"],
});

const preset = (id: string, name: string, description: string, patch: Partial<EnvironmentConfig>): EnvironmentRecord => ({
  id,
  name,
  description,
  source: "preset",
  updatedAt: "2026-12-10 10:00",
  versions: [
    { version: 3, status: "ready", note: "更新系统安全补丁", createdAt: "2026-12-10 10:00", createdBy: "平台", buildSeconds: 96, config: config(patch) },
    { version: 2, status: "ready", note: "更新运行时版本", createdAt: "2026-11-05 10:00", createdBy: "平台", buildSeconds: 91, config: config(patch) },
  ],
});

const INITIAL: EnvironmentState = {
  environments: [
    {
      id: "env-risk-analysis",
      name: "风控数据分析",
      description: "在数据分析环境上加了风控团队自己的依赖包和内网数据源",
      source: "custom",
      updatedAt: "2026-12-23 13:58",
      versions: [
        { version: 7, status: "ready", note: "新增特征计算依赖包", createdAt: "2026-12-23 13:58", createdBy: "赵士杰", buildSeconds: 148, config: { ...ANALYSIS, pythonPackages: `${ANALYSIS.pythonPackages}\nfeaturetools==1.31.0` } },
        { version: 6, status: "ready", note: "内存调到 8 GB", createdAt: "2026-12-16 11:20", createdBy: "赵士杰", buildSeconds: 131, config: ANALYSIS },
        { version: 5, status: "failed", note: "升级 pandas", createdAt: "2026-12-15 17:42", createdBy: "刘浩然", buildSeconds: 37, failReason: "依赖包 pandas==3.9 不存在，请核对版本号", config: { ...ANALYSIS, pythonPackages: "pandas==3.9" } },
        { version: 4, status: "disabled", note: "首次加入内网数据源", createdAt: "2026-12-02 09:30", createdBy: "赵士杰", buildSeconds: 127, config: { ...ANALYSIS, spec: "2 核 4 GB" } },
      ],
    },
    {
      id: "env-regression",
      name: "回归测试",
      description: "带浏览器和代码仓库工具，给测试智能体用",
      source: "custom",
      updatedAt: "2026-12-21 16:05",
      versions: [
        { version: 2, status: "ready", note: "加入 Playwright", createdAt: "2026-12-21 16:05", createdBy: "周天野", buildSeconds: 173, config: config({ imageId: "img-browser", spec: "4 核 8 GB", nodePackages: "playwright@1.56.0", outboundDomains: ["git.example.com", "test.example.com"] }) },
        { version: 1, status: "ready", note: "首次创建", createdAt: "2026-12-12 14:10", createdBy: "周天野", buildSeconds: 88, config: config({ imageId: "img-node", outboundDomains: ["git.example.com"] }) },
      ],
    },
    {
      id: "env-lab-cluster",
      name: "科研内网集群",
      description: "沙箱跑在实验室自己的集群里，数据不出内网",
      source: "self-hosted",
      updatedAt: "2026-12-18 09:25",
      versions: [],
      host: { connected: true, lastSeen: "2026-12-23 14:29", location: "实验室集群", capacity: 20 },
    },
    preset("env-general", "通用执行", "运行脚本、处理文件，适合大多数智能体", {}),
    preset("env-browser", "浏览器操作", "带浏览器，可以打开网页、截图和填写表单", { imageId: "img-browser", spec: "4 核 8 GB", outbound: "open" }),
    preset("env-analysis", "数据分析", "带常用的数据处理和画图工具", { ...ANALYSIS, outboundDomains: [] }),
    preset("env-document", "文档处理", "读写 Word、Excel、PPT 和 PDF", { imageId: "img-document", outbound: "none" }),
  ],
  bindings: [
    { agentId: "claw-risk-review", environmentId: "env-risk-analysis", version: 7 },
    { agentId: "claw-research-pm", environmentId: "env-risk-analysis", version: "latest" },
    { agentId: "hosted-test", environmentId: "env-regression", version: 2 },
    { agentId: "claw-scientific-research", environmentId: "env-lab-cluster", version: "latest" },
    { agentId: "multi-agent-scientific-research", environmentId: "env-lab-cluster", version: "latest" },
    { agentId: "claw-ops-watch", environmentId: "env-general", version: "latest" },
    { agentId: "claw-office-assist", environmentId: "env-document", version: "latest" },
    { agentId: "claw-sales-pilot", environmentId: "env-general", version: 2 },
    { agentId: "hosted-tender", environmentId: "env-document", version: 3 },
  ],
  images: [
    { id: "img-base", name: "通用基础镜像", kind: "platform", address: "platform/base", software: "Ubuntu 24.04、Python 3.12、Node.js 22、Git", version: "2026.12", status: "ready", updatedAt: "2026-12-10 10:00" },
    { id: "img-python", name: "数据分析镜像", kind: "platform", address: "platform/python-data", software: "Python 3.12、JupyterLab、常用画图库", version: "2026.12", status: "ready", updatedAt: "2026-12-10 10:00" },
    { id: "img-browser", name: "浏览器镜像", kind: "platform", address: "platform/browser", software: "Chromium、Node.js 22、中文字体", version: "2026.12", status: "ready", updatedAt: "2026-12-10 10:00" },
    { id: "img-document", name: "文档处理镜像", kind: "platform", address: "platform/document", software: "LibreOffice、Pandoc、中文字体", version: "2026.12", status: "ready", updatedAt: "2026-12-10 10:00" },
    { id: "img-node", name: "Node.js 镜像", kind: "platform", address: "platform/node", software: "Node.js 22、pnpm、Git", version: "2026.12", status: "ready", updatedAt: "2026-12-10 10:00" },
    { id: "img-risk", name: "风控模型镜像", kind: "custom", address: "registry.example.com/risk/runtime:1.8", software: "Python 3.11、风控评分库", version: "1.8", status: "pending", updatedAt: "2026-12-23 10:12" },
    { id: "img-legacy", name: "老报表工具镜像", kind: "custom", address: "registry.example.com/report/legacy:0.4", software: "Java 8、报表工具", version: "0.4", status: "failed", failReason: "扫描发现 3 个高危漏洞，主要来自 Java 8 运行时。升级基础镜像后重新添加。", updatedAt: "2026-12-19 15:40" },
  ],
  sandboxes: [
    { id: "sbx-7f21", user: "赵士杰", sessions: [{ agentId: "claw-risk-review", title: "12 月授信复核" }], environmentId: "env-risk-analysis", version: 7, status: "abnormal", startedAt: "2026-12-23 14:26", expiresAt: "2026-12-24 14:26", logs: ["14:26:03 拉取环境 风控数据分析 v7", "14:26:18 启动沙箱", "14:26:48 加载 featuretools 超时，30 秒内没有响应", "14:26:49 启动失败，等待重试"] },
    { id: "sbx-7e90", user: "周天野", sessions: [{ agentId: "claw-research-pm", title: "需求排期汇总" }], environmentId: "env-risk-analysis", version: 7, status: "running", cpu: 46, memory: 58, startedAt: "2026-12-23 14:02", expiresAt: "2026-12-24 14:02", logs: ["14:02:11 启动沙箱，用时 9 秒", "14:02:21 挂载存储 40 GB", "14:05:40 执行 summarize.py", "14:29:02 写入 排期汇总.xlsx"] },
    { id: "sbx-7e44", user: "周天野", sessions: [{ agentId: "hosted-test", title: "支付流程回归" }, { agentId: "hosted-test", title: "登录页回归" }], environmentId: "env-regression", version: 2, status: "running", cpu: 71, memory: 64, startedAt: "2026-12-23 09:51", expiresAt: "2026-12-24 09:51", logs: ["09:51:30 启动沙箱，用时 14 秒", "13:52:02 打开 test.example.com", "14:28:47 支付流程回归已完成 86 / 120 个用例"] },
    { id: "sbx-7e12", user: "雷艳艳", sessions: [], environmentId: "env-document", version: 3, status: "idle", cpu: 1, memory: 22, startedAt: "2026-12-23 09:05", expiresAt: "2026-12-24 09:05", logs: ["09:05:09 启动沙箱，用时 6 秒", "09:17:40 差旅报销核对完成", "13:46:35 生成 周会纪要.docx"] },
    { id: "sbx-7d8a", user: "邸若楠", sessions: [{ agentId: "claw-ops-watch", title: "磁盘告警排查" }], environmentId: "env-general", version: 3, status: "running", cpu: 18, memory: 31, startedAt: "2026-12-23 08:32", expiresAt: "2026-12-24 08:32", logs: ["08:32:04 启动沙箱，用时 5 秒", "14:18:20 读取 disk-usage.log", "14:27:11 执行 cleanup_check.sh"] },
    { id: "sbx-7d51", user: "赵士杰", sessions: [{ agentId: "hosted-tender", title: "城南项目标书" }], environmentId: "env-document", version: 3, status: "starting", startedAt: "2026-12-23 14:30", expiresAt: "2026-12-24 14:30", logs: ["14:30:01 拉取环境 文档处理 v3"] },
    { id: "sbx-7c02", user: "雷艳艳", sessions: [{ agentId: "claw-scientific-research", title: "材料文献综述" }], environmentId: "env-lab-cluster", status: "running", cpu: 39, memory: 47, startedAt: "2026-12-23 11:18", expiresAt: "2026-12-24 11:18", logs: ["11:18:22 在实验室集群启动沙箱，用时 21 秒", "14:20:16 已读取 64 篇文献"] },
    { id: "sbx-7b46", user: "刘浩然", sessions: [{ agentId: "claw-ops-watch", title: "夜间巡检" }, { agentId: "claw-ops-watch", title: "网关变更检查" }], environmentId: "env-general", version: 3, status: "running", cpu: 24, memory: 35, startedAt: "2026-12-22 22:00", expiresAt: "2026-12-23 22:00", logs: ["22:00:04 启动沙箱，用时 5 秒", "14:30:00 第 34 轮巡检完成，没有发现异常"] },
    { id: "sbx-7b19", user: "Rowan", sessions: [], environmentId: "env-document", version: 3, status: "idle", cpu: 1, memory: 19, startedAt: "2026-12-22 16:20", expiresAt: "2026-12-23 16:20", logs: ["16:20:12 启动沙箱，用时 6 秒", "10:42:08 生成 项目汇报.pptx"] },
    { id: "sbx-7a37", user: "孙佳怡", sessions: [], environmentId: "env-document", version: 3, status: "recycled", startedAt: "2026-12-22 09:05", expiresAt: "2026-12-23 09:05", logs: ["09:05:12 启动沙箱，用时 6 秒", "17:36:50 合同要点整理完成", "09:05:12 到期，自动回收"] },
  ],
};

/** 刷新时还停在“构建中”“检查中”的，按已经完成处理。 */
function settle(state: EnvironmentState): EnvironmentState {
  return {
    ...state,
    environments: state.environments.map((env) => ({
      ...env,
      versions: env.versions.map((item) => (item.status === "building" ? finishBuild(item) : item)),
    })),
    images: state.images.map((image) => (image.status === "checking" ? { ...image, status: "pending" } : image)),
  };
}

const store = createBrowserStore("agentos.environments.v2", INITIAL, settle);

export const useEnvironmentState = store.use;

export function useEnvironment(id: string) {
  return store.use().environments.find((env) => env.id === id);
}

/** 最新的可用版本，跟随最新的智能体用它。 */
export function latestReady(env: EnvironmentRecord) {
  return env.versions.find((item) => item.status === "ready");
}

export function resolveVersion(env: EnvironmentRecord, binding: EnvironmentBinding) {
  return binding.version === "latest" ? latestReady(env)?.version : binding.version;
}

export function isVersionInUse(env: EnvironmentRecord, version: number, bindings: EnvironmentBinding[]) {
  return bindings.some((item) => item.environmentId === env.id && resolveVersion(env, item) === version);
}

export function isSandboxActive(sandbox: SandboxRecord) {
  return sandbox.status !== "recycled";
}

export function splitLines(text: string) {
  return text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
}

/** 依赖包要写明版本，否则每次构建装到的可能不一样。 */
export function findUnpinnedPackage(text: string, separator: "==" | "@") {
  return splitLines(text).find((line) => {
    const index = line.lastIndexOf(separator);
    return index <= 0 || index + separator.length >= line.length;
  });
}

function finishBuild(item: EnvironmentVersion): EnvironmentVersion {
  if (/\bexit\s+[1-9]/.test(item.config.buildScript)) {
    return { ...item, status: "failed", buildSeconds: 24, failReason: "构建脚本返回了错误，请检查脚本后重新保存" };
  }
  return { ...item, status: "ready", buildSeconds: 90 + splitLines(`${item.config.pythonPackages}\n${item.config.nodePackages}`).length * 12 };
}

function patchEnvironment(id: string, change: (env: EnvironmentRecord) => EnvironmentRecord) {
  store.set((state) => ({ ...state, environments: state.environments.map((env) => (env.id === id ? change(env) : env)) }));
}

function patchVersion(id: string, version: number, change: (item: EnvironmentVersion) => EnvironmentVersion) {
  patchEnvironment(id, (env) => ({
    ...env,
    versions: env.versions.map((item) => (item.version === version ? change(item) : item)),
  }));
}

function startBuild(id: string, version: number) {
  window.setTimeout(() => patchVersion(id, version, (item) => (item.status === "building" ? finishBuild(item) : item)), 2500);
}

function newVersion(version: number, note: string, value: EnvironmentConfig): EnvironmentVersion {
  return { version, status: "building", note, createdAt: currentTimestamp(), createdBy: CURRENT_USER, config: value };
}

export function createEnvironment(input: { name: string; description: string; config: EnvironmentConfig }) {
  const id = `env-${Date.now()}`;
  store.set((state) => ({
    ...state,
    environments: [
      { id, name: input.name, description: input.description, source: "custom", updatedAt: currentTimestamp(), versions: [newVersion(1, "首次创建", input.config)] },
      ...state.environments,
    ],
  }));
  startBuild(id, 1);
  return id;
}

export function createSelfHosted(input: { name: string; description: string; location: string; capacity: number }) {
  const id = `env-${Date.now()}`;
  store.set((state) => ({
    ...state,
    environments: [
      {
        id,
        name: input.name,
        description: input.description,
        source: "self-hosted",
        updatedAt: currentTimestamp(),
        versions: [],
        host: { connected: false, location: input.location, capacity: input.capacity },
      },
      ...state.environments,
    ],
  }));
  return id;
}

/** 保存修改。配置有变化才产生新版本，返回新版本号。 */
export function saveEnvironment(id: string, input: { name: string; description: string; note: string; config: EnvironmentConfig }) {
  const env = store.get().environments.find((item) => item.id === id);
  if (!env) return undefined;
  const changed = JSON.stringify(env.versions[0]?.config) !== JSON.stringify(input.config);
  const next = (env.versions[0]?.version ?? 0) + 1;
  patchEnvironment(id, (current) => ({
    ...current,
    name: input.name,
    description: input.description,
    updatedAt: currentTimestamp(),
    versions: changed ? [newVersion(next, input.note || "修改配置", input.config), ...current.versions] : current.versions,
  }));
  if (!changed) return undefined;
  startBuild(id, next);
  return next;
}

export function removeEnvironment(id: string) {
  store.set((state) => ({ ...state, environments: state.environments.filter((env) => env.id !== id) }));
}

export function setVersionDisabled(id: string, version: number, disabled: boolean) {
  patchVersion(id, version, (item) => ({ ...item, status: disabled ? "disabled" : "ready" }));
}

export function removeVersion(id: string, version: number) {
  patchEnvironment(id, (env) => ({ ...env, versions: env.versions.filter((item) => item.version !== version) }));
}

export function setBindingVersion(agentId: string, version: number | "latest") {
  store.set((state) => ({
    ...state,
    bindings: state.bindings.map((item) => (item.agentId === agentId ? { ...item, version } : item)),
  }));
}

/** 给智能体选环境。原来选过的会被替换。 */
export function bindEnvironment(binding: EnvironmentBinding) {
  store.set((state) => ({
    ...state,
    bindings: [...state.bindings.filter((item) => item.agentId !== binding.agentId), binding],
  }));
}

export function addImage(input: Pick<EnvironmentImage, "name" | "address" | "software" | "credentialId">) {
  const id = `img-${Date.now()}`;
  const tag = input.address.split("/").pop()?.split(":")[1] ?? "latest";
  store.set((state) => ({
    ...state,
    images: [{ id, ...input, kind: "custom", version: tag, status: "checking", updatedAt: currentTimestamp() }, ...state.images],
  }));
  window.setTimeout(() => {
    store.set((state) => ({
      ...state,
      images: state.images.map((image) => (image.id === id && image.status === "checking" ? { ...image, status: "pending" } : image)),
    }));
  }, 2500);
}

/** 审批结果。镜像准入在“准入与审批”里处理。 */
export function approveImage(id: string, passed: boolean, reason?: string) {
  store.set((state) => ({
    ...state,
    images: state.images.map((image) =>
      image.id === id
        ? { ...image, status: passed ? "ready" : "failed", failReason: passed ? undefined : reason, updatedAt: currentTimestamp() }
        : image
    ),
  }));
}

export function removeImage(id: string) {
  store.set((state) => ({ ...state, images: state.images.filter((image) => image.id !== id) }));
}

export function stopSandbox(id: string) {
  store.set((state) => ({
    ...state,
    sandboxes: state.sandboxes.map((item) =>
      item.id === id
        ? {
            ...item,
            status: "recycled",
            sessions: [],
            expiresAt: currentTimestamp(),
            cpu: undefined,
            memory: undefined,
            logs: [...item.logs, `${currentTimestamp().slice(11)} ${CURRENT_USER}终止了沙箱`],
          }
        : item
    ),
  }));
}
