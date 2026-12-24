import { currentTimestamp, CURRENT_USER } from "@/lib/agentos/agent-store";
import { createBrowserStore } from "@/lib/agentos/browser-store";
import { formatDateTime } from "@/lib/agentos/format";

export type AlertLevel = "critical" | "warning";
/** 指标自己恢复没有，和人处理到哪一步，是两件事，分开记。 */
export type AlertMetricState = "firing" | "recovered";
export type AlertHandleState = "todo" | "doing" | "closed";

export const ALERT_LEVEL_LABEL: Record<AlertLevel, string> = { critical: "严重", warning: "警告" };
export const ALERT_METRIC_LABEL: Record<AlertMetricState, string> = { firing: "触发中", recovered: "已恢复" };
export const ALERT_HANDLE_LABEL: Record<AlertHandleState, string> = { todo: "待认领", doing: "处理中", closed: "已关闭" };

export type RuleTarget = "platform" | "service" | "cli" | "environment" | "resource";

export const RULE_TARGET_LABEL: Record<RuleTarget, string> = {
  platform: "平台运行的智能体",
  service: "外部服务",
  cli: "本地 CLI",
  environment: "执行环境与沙箱",
  resource: "计算资源",
};

export type MetricKey =
  | "failRate"
  | "p95"
  | "availability"
  | "restarts"
  | "stuckTasks"
  | "heartbeat"
  | "probeFailures"
  | "startFailRate"
  | "startWait"
  | "sandboxUsage"
  | "cpu"
  | "memory";

export interface MetricMeta {
  label: string;
  unit: string;
  targets: RuleTarget[];
  warning: number;
  critical: number;
  /** 比率类指标要有足够的次数才判断，避免跑 1 次失败就报 100% */
  sampled?: boolean;
  /** 低于阈值才算异常 */
  lowerIsWorse?: boolean;
  /** 示例曲线的平时水平和波动 */
  usual: number;
  swing: number;
}

export const METRICS: Record<MetricKey, MetricMeta> = {
  failRate: { label: "失败率", unit: "%", targets: ["platform", "service"], warning: 5, critical: 10, sampled: true, usual: 2.2, swing: 2.4 },
  p95: { label: "P95 耗时", unit: "秒", targets: ["platform", "service"], warning: 15, critical: 30, sampled: true, usual: 5, swing: 4 },
  availability: { label: "服务可用率", unit: "%", targets: ["platform"], warning: 99.5, critical: 99, lowerIsWorse: true, usual: 99.8, swing: 0.6 },
  restarts: { label: "实例异常重启", unit: "次", targets: ["platform"], warning: 1, critical: 3, usual: 0.3, swing: 1.4 },
  stuckTasks: { label: "超时未结束的任务", unit: "个", targets: ["platform"], warning: 3, critical: 10, usual: 1, swing: 3 },
  heartbeat: { label: "心跳中断时长", unit: "分钟", targets: ["cli"], warning: 3, critical: 10, usual: 0.4, swing: 3 },
  probeFailures: { label: "连续探测失败", unit: "次", targets: ["service"], warning: 2, critical: 5, usual: 0.2, swing: 1.6 },
  startFailRate: { label: "沙箱启动失败率", unit: "%", targets: ["environment"], warning: 3, critical: 5, sampled: true, usual: 1, swing: 2 },
  startWait: { label: "沙箱启动等待", unit: "秒", targets: ["environment"], warning: 20, critical: 60, usual: 9, swing: 12 },
  sandboxUsage: { label: "沙箱占用率", unit: "%", targets: ["environment"], warning: 85, critical: 95, usual: 62, swing: 22 },
  cpu: { label: "CPU 使用率", unit: "%", targets: ["resource"], warning: 80, critical: 90, usual: 58, swing: 24 },
  memory: { label: "内存使用率", unit: "%", targets: ["resource"], warning: 85, critical: 95, usual: 66, swing: 20 },
};

export type NoDataPolicy = "keep" | "alert" | "ok";

export const NO_DATA_LABEL: Record<NoDataPolicy, string> = {
  keep: "保持上一次的状态",
  alert: "当作异常，触发告警",
  ok: "当作正常",
};

export interface RuleInput {
  name: string;
  target: RuleTarget;
  /** 空表示这一类里已发布的全部 */
  agentIds: string[];
  metric: MetricKey;
  warning: number;
  critical: number;
  forMinutes: number;
  minSamples?: number;
  recoverMinutes: number;
  noData: NoDataPolicy;
  groupId: string;
  repeatMinutes: number;
}

export interface AlertRule extends RuleInput {
  id: string;
  preset: boolean;
  enabled: boolean;
}

export type NotifyChannel = "inbox" | "wecom" | "dingtalk" | "feishu" | "sms" | "email";

export const CHANNEL_LABEL: Record<NotifyChannel, string> = {
  inbox: "站内信",
  wecom: "企业微信",
  dingtalk: "钉钉",
  feishu: "飞书",
  sms: "短信",
  email: "邮件",
};

export interface NotifyGroupInput {
  name: string;
  members: string[];
  channels: NotifyChannel[];
  hours: "always" | "workday";
  /** 多少分钟没人认领就升级，0 表示不升级 */
  escalateMinutes: number;
  escalateTo?: string;
}

export interface NotifyGroup extends NotifyGroupInput {
  id: string;
}

export const HOURS_LABEL: Record<NotifyGroup["hours"], string> = { always: "全天", workday: "工作日 9:00 到 18:00" };

export const PEOPLE = ["邸若楠", "赵士杰", "周天野", "雷艳艳", "刘浩然", "孙佳怡", "陈雨桐"];

export type AlertLogKind = "metric" | "notify" | "person";

export interface AlertLog {
  time: string;
  kind: AlertLogKind;
  text: string;
}

export interface AlertClue {
  text: string;
  note: string;
  href?: string;
}

export interface AlertRecord {
  id: string;
  level: AlertLevel;
  name: string;
  target: RuleTarget;
  objectName: string;
  objectHref?: string;
  metric: MetricKey;
  value: string;
  condition: string;
  startedAt: string;
  duration: string;
  metricState: AlertMetricState;
  handleState: AlertHandleState;
  assignee?: string;
  repeats: number;
  mutedUntil?: string;
  ruleId: string;
  impact: string;
  clues: AlertClue[];
  cause?: string;
  action?: string;
  logs: AlertLog[];
  curve: { from: string; threshold: number; usual: number; peak: number; startIndex: number; endIndex?: number; linear?: boolean };
}

interface MonitoringState {
  alerts: AlertRecord[];
  rules: AlertRule[];
  groups: NotifyGroup[];
}

const DAY = "2026-12-23";
const log = (time: string, kind: AlertLogKind, text: string, day = DAY): AlertLog => ({ time: `${day} ${time}`, kind, text });

const rule = (input: Partial<AlertRule> & Pick<AlertRule, "id" | "name" | "target" | "metric" | "groupId">): AlertRule => ({
  agentIds: [],
  warning: METRICS[input.metric].warning,
  critical: METRICS[input.metric].critical,
  forMinutes: 5,
  minSamples: METRICS[input.metric].sampled ? 10 : undefined,
  recoverMinutes: 10,
  noData: "keep",
  repeatMinutes: 30,
  preset: true,
  enabled: true,
  ...input,
});

const INITIAL: MonitoringState = {
  alerts: [
    {
      id: "AL-1042", level: "critical", name: "失败率过高", target: "platform", objectName: "风控审核 Claw", objectHref: "/claw-hub-next/claws/claw-risk-review",
      metric: "failRate", value: "18.4%", condition: "失败率持续 5 分钟高于 10%", startedAt: `${DAY} 14:06`, duration: "24 分钟",
      metricState: "firing", handleState: "todo", repeats: 5, ruleId: "rule-fail-rate",
      impact: "过去 24 分钟有 37 个会话失败，涉及 21 位用户",
      clues: [
        { text: "环境“风控数据分析”的沙箱启动失败率升高", note: "14:02 开始，用的是同一个环境，可能是同一个原因", href: "/monitoring/alerts/AL-1041" },
        { text: "环境“风控数据分析”更新到 v7", note: "13:58，告警前 8 分钟的变更", href: "/environments/env-risk-analysis?tab=versions" },
        { text: "失败的 37 条链路里，34 条停在“启动沙箱”", note: "来自链路追踪", href: "/trace?agent=%E9%A3%8E%E6%8E%A7%E5%AE%A1%E6%A0%B8%20Claw&status=failed" },
      ],
      logs: [
        log("14:06", "metric", "触发告警，失败率 11.2%"),
        log("14:06", "notify", "通知“智能体值班组”：站内信、企业微信已送达"),
        log("14:21", "notify", "15 分钟无人认领，升级通知赵士杰：站内信已送达"),
      ],
      curve: { from: "13:30", threshold: 10, usual: 2, peak: 18.4, startIndex: 36 },
    },
    {
      id: "AL-1041", level: "critical", name: "沙箱启动失败率过高", target: "environment", objectName: "风控数据分析 v7", objectHref: "/environments/env-risk-analysis",
      metric: "startFailRate", value: "12%", condition: "沙箱启动失败率持续 5 分钟高于 5%", startedAt: `${DAY} 14:02`, duration: "28 分钟",
      metricState: "firing", handleState: "doing", assignee: "刘浩然", repeats: 6, ruleId: "rule-sandbox-start",
      impact: "影响 2 个智能体：风控审核 Claw、研发生命周期 Claw",
      clues: [
        { text: "环境“风控数据分析”更新到 v7", note: "13:58，告警前 4 分钟的变更，可以把智能体换回 v6", href: "/environments/env-risk-analysis?tab=agents" },
        { text: "风控审核 Claw 失败率过高", note: "用的是同一个环境，可能是同一个原因", href: "/monitoring/alerts/AL-1042" },
      ],
      logs: [
        log("14:02", "metric", "触发告警，启动失败率 6.1%"),
        log("14:02", "notify", "通知“平台运维组”：站内信、短信已送达"),
        log("14:09", "person", "刘浩然认领"),
        log("14:18", "person", "刘浩然备注：v7 新增的依赖包加载超时，正在核对"),
      ],
      curve: { from: "13:30", threshold: 5, usual: 0.8, peak: 12, startIndex: 32 },
    },
    {
      id: "AL-1040", level: "critical", name: "心跳中断", target: "cli", objectName: "代码助手", objectHref: "/agents/cli-code",
      metric: "heartbeat", value: "6.6 小时", condition: "心跳中断超过 10 分钟", startedAt: `${DAY} 07:55`, duration: "6 小时 35 分钟",
      metricState: "firing", handleState: "todo", repeats: 13, ruleId: "rule-heartbeat",
      impact: "平台连不上周天野的 MacBook Pro，派发给它的新任务会排队",
      clues: [{ text: "连接器最后一次心跳是 07:52", note: "它跑在平台外面，看不到这台机器的 CPU 和内存", href: "/agents/cli-code?tab=connection" }],
      logs: [
        log("07:55", "metric", "触发告警，心跳中断 3 分钟"),
        log("07:55", "notify", "通知“研发效能组”：站内信已送达"),
        log("08:02", "metric", "升为严重，心跳中断 10 分钟"),
      ],
      curve: { from: "07:11", threshold: 10, usual: 0, peak: 19, startIndex: 44, linear: true },
    },
    {
      id: "AL-1039", level: "warning", name: "内存使用率偏高", target: "resource", objectName: "计算节点组 A",
      metric: "memory", value: "86%", condition: "内存使用率持续 10 分钟高于 85%", startedAt: `${DAY} 13:40`, duration: "50 分钟",
      metricState: "firing", handleState: "doing", assignee: CURRENT_USER, repeats: 2, mutedUntil: `${DAY} 16:00`, ruleId: "rule-memory",
      impact: "暂时没有影响智能体运行",
      clues: [{ text: "运行中的沙箱从 4 个增加到 9 个", note: "今天用的人变多，沙箱 24 小时后到期回收", href: "/environments?tab=sandboxes" }],
      logs: [
        log("13:40", "metric", "触发告警，内存使用率 85.4%"),
        log("13:40", "notify", "通知“平台运维组”：站内信已送达，短信发送失败，1 分钟后重发成功"),
        log("13:52", "person", `${CURRENT_USER}认领`),
        log("13:54", "person", `${CURRENT_USER}静默到 16:00：批量任务占用，结束后会回落`),
      ],
      curve: { from: "13:30", threshold: 85, usual: 70, peak: 86, startIndex: 10 },
    },
    {
      id: "AL-1036", level: "warning", name: "响应变慢", target: "service", objectName: "供应商询价智能体", objectHref: "/agents/a2a-supplier",
      metric: "p95", value: "6.8 秒", condition: "P95 耗时持续 10 分钟高于 8 秒", startedAt: `${DAY} 11:20`, duration: "32 分钟",
      metricState: "recovered", handleState: "doing", assignee: CURRENT_USER, repeats: 3, ruleId: "rule-service-slow",
      impact: "恢复前有 12 个会话等待超过 8 秒",
      clues: [{ text: "只统计平台调用对方服务这一段", note: "对方内部的耗时，平台看不到", href: "/trace?agent=%E4%BE%9B%E5%BA%94%E5%95%86%E8%AF%A2%E4%BB%B7%E6%99%BA%E8%83%BD%E4%BD%93" }],
      logs: [
        log("11:20", "metric", "触发告警，P95 耗时 8.6 秒"),
        log("11:20", "notify", "通知“智能体值班组”：站内信、企业微信已送达"),
        log("11:26", "person", `${CURRENT_USER}认领`),
        log("11:52", "metric", "指标连续 10 分钟正常，自动恢复"),
        log("11:52", "notify", "已发送恢复通知"),
      ],
      curve: { from: "10:56", threshold: 8, usual: 5, peak: 9.2, startIndex: 24, endIndex: 46 },
    },
    {
      id: "AL-1031", level: "warning", name: "任务超时未结束", target: "platform", objectName: "科研多智能体", objectHref: "/multi-agent/create?id=multi-agent-scientific-research",
      metric: "stuckTasks", value: "0 个", condition: "超时任务多于 3 个", startedAt: "2026-12-22 20:15", duration: "41 分钟",
      metricState: "recovered", handleState: "closed", assignee: "雷艳艳", repeats: 2, ruleId: "rule-stuck",
      impact: "5 个任务超时，都已重跑", clues: [],
      cause: "成员智能体互相等待结果", action: "终止 5 个任务并重跑，把单个成员的等待上限改为 10 分钟",
      logs: [
        log("20:15", "metric", "触发告警，超时任务 4 个", "2026-12-22"),
        log("20:22", "person", "雷艳艳认领", "2026-12-22"),
        log("20:56", "metric", "指标连续 10 分钟正常，自动恢复", "2026-12-22"),
        log("21:10", "person", "雷艳艳关闭告警", "2026-12-22"),
      ],
      curve: { from: "20:00", threshold: 3, usual: 0, peak: 5, startIndex: 15, endIndex: 46 },
    },
  ],
  rules: [
    rule({ id: "rule-fail-rate", name: "智能体失败率过高", target: "platform", metric: "failRate", groupId: "group-agent" }),
    rule({ id: "rule-service-slow", name: "外部服务响应变慢", target: "service", metric: "p95", warning: 8, critical: 20, forMinutes: 10, groupId: "group-agent" }),
    rule({ id: "rule-heartbeat", name: "本地 CLI 掉线", target: "cli", agentIds: ["cli-code", "cli-deploy"], metric: "heartbeat", forMinutes: 1, recoverMinutes: 5, noData: "alert", groupId: "group-dev" }),
    rule({ id: "rule-sandbox-start", name: "沙箱启动失败率过高", target: "environment", metric: "startFailRate", noData: "ok", groupId: "group-ops" }),
    rule({ id: "rule-memory", name: "计算节点内存偏高", target: "resource", metric: "memory", forMinutes: 10, noData: "alert", groupId: "group-ops" }),
    rule({ id: "rule-stuck", name: "任务超时未结束", target: "platform", metric: "stuckTasks", noData: "ok", groupId: "group-agent" }),
    rule({ id: "rule-tender", name: "标书审查可用率", target: "platform", agentIds: ["hosted-tender"], metric: "availability", noData: "alert", groupId: "group-agent", preset: false, enabled: false }),
  ],
  groups: [
    { id: "group-agent", name: "智能体值班组", members: ["邸若楠", "孙佳怡"], channels: ["inbox", "wecom"], hours: "always", escalateMinutes: 15, escalateTo: "赵士杰" },
    { id: "group-ops", name: "平台运维组", members: ["刘浩然", "邸若楠"], channels: ["inbox", "sms"], hours: "always", escalateMinutes: 10, escalateTo: "赵士杰" },
    { id: "group-dev", name: "研发效能组", members: ["周天野"], channels: ["inbox"], hours: "workday", escalateMinutes: 0 },
  ],
};

const store = createBrowserStore("agentos.monitoring.v1", INITIAL);

export const useMonitoring = store.use;

/** 静默到期后按没有静默处理。 */
export function activeMute(alert: AlertRecord) {
  return alert.metricState === "firing" && alert.mutedUntil && alert.mutedUntil > currentTimestamp() ? alert.mutedUntil : undefined;
}

export function sortAlerts(alerts: AlertRecord[]) {
  const weight = (alert: AlertRecord) => (alert.level === "critical" ? 0 : 2) + (alert.handleState === "todo" ? 0 : 1);
  return [...alerts].sort((a, b) => weight(a) - weight(b));
}

function patchAlerts(ids: string[], change: (alert: AlertRecord) => AlertRecord) {
  store.set((state) => ({ ...state, alerts: state.alerts.map((alert) => (ids.includes(alert.id) ? change(alert) : alert)) }));
}

const withLog = (alert: AlertRecord, text: string): AlertLog[] => [...alert.logs, { time: currentTimestamp(), kind: "person", text }];

export function claimAlerts(ids: string[]) {
  patchAlerts(ids, (alert) =>
    alert.handleState === "todo"
      ? { ...alert, handleState: "doing", assignee: CURRENT_USER, logs: withLog(alert, `${CURRENT_USER}认领`) }
      : alert
  );
}

export function transferAlert(id: string, to: string, note: string) {
  patchAlerts([id], (alert) => ({
    ...alert,
    assignee: to,
    logs: withLog(alert, `${CURRENT_USER}转交给${to}${note ? `：${note}` : ""}`),
  }));
}

export function muteAlert(id: string, hours: number, reason: string) {
  const until = formatDateTime(Date.now() + hours * 3_600_000);
  patchAlerts([id], (alert) => ({ ...alert, mutedUntil: until, logs: withLog(alert, `${CURRENT_USER}静默到 ${until}：${reason}`) }));
}

export function unmuteAlert(id: string) {
  patchAlerts([id], (alert) => ({ ...alert, mutedUntil: undefined, logs: withLog(alert, `${CURRENT_USER}取消静默`) }));
}

export function noteAlert(id: string, note: string) {
  patchAlerts([id], (alert) => ({ ...alert, logs: withLog(alert, `${CURRENT_USER}备注：${note}`) }));
}

export function closeAlert(id: string, cause: string, action: string) {
  patchAlerts([id], (alert) => ({ ...alert, handleState: "closed", cause, action, logs: withLog(alert, `${CURRENT_USER}关闭告警`) }));
}

export function reopenAlert(id: string) {
  patchAlerts([id], (alert) => ({
    ...alert,
    handleState: "doing",
    assignee: CURRENT_USER,
    logs: withLog(alert, `${CURRENT_USER}重新打开`),
  }));
}

export function saveRule(input: RuleInput, id?: string) {
  store.set((state) => ({
    ...state,
    rules: id
      ? state.rules.map((item) => (item.id === id ? { ...item, ...input } : item))
      : [...state.rules, { ...input, id: `rule-${Date.now()}`, preset: false, enabled: true }],
  }));
}

export function setRuleEnabled(id: string, enabled: boolean) {
  store.set((state) => ({ ...state, rules: state.rules.map((item) => (item.id === id ? { ...item, enabled } : item)) }));
}

export function removeRule(id: string) {
  store.set((state) => ({ ...state, rules: state.rules.filter((item) => item.id !== id) }));
}

export function saveGroup(input: NotifyGroupInput, id?: string) {
  store.set((state) => ({
    ...state,
    groups: id
      ? state.groups.map((item) => (item.id === id ? { ...item, ...input } : item))
      : [...state.groups, { ...input, id: `group-${Date.now()}` }],
  }));
}

export function removeGroup(id: string) {
  store.set((state) => ({ ...state, groups: state.groups.filter((item) => item.id !== id) }));
}

export function describeCondition(item: Pick<RuleInput, "metric" | "warning" | "critical" | "forMinutes">) {
  const meta = METRICS[item.metric];
  const compare = meta.lowerIsWorse ? "低于" : "高于";
  const unit = meta.unit === "%" ? "%" : ` ${meta.unit}`;
  return `${meta.label}持续 ${item.forMinutes} 分钟${compare} ${item.warning}${unit}为警告，${compare} ${item.critical}${unit}为严重`;
}

/** 固定种子的示例波动，同一个位置每次都一样。 */
function noise(seed: number) {
  const x = Math.sin(seed * 127.1 + 3.7) * 43758.5;
  return x - Math.floor(x);
}

const round = (value: number) => Math.round(value * 100) / 100;

export const WEEK_LABELS = Array.from({ length: 168 }, (_, index) => {
  const date = new Date(2026, 11, 16, 15 + index);
  return `${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")} ${String(date.getHours()).padStart(2, "0")}:00`;
});

const SPIKES = new Set([30, 31, 32, 77, 78, 120, 121, 122, 123]);

/** 过去 7 天每小时的指标，给规则预览用。 */
export function weekSeries(metric: MetricKey) {
  const { usual, swing, unit, lowerIsWorse } = METRICS[metric];
  return WEEK_LABELS.map((_, index) => {
    const base = usual + (noise(index + usual) - 0.5) * swing;
    const spike = SPIKES.has(index) ? swing * (1.2 + noise(index) * 2.2) : 0;
    const value = lowerIsWorse ? base - spike * 0.5 : base + spike;
    return round(unit === "%" ? Math.min(100, Math.max(0, value)) : Math.max(0, value));
  });
}

/** 按阈值回看 7 天会触发几次。 */
export function countHits(metric: MetricKey, warning: number, critical: number) {
  const worse = (value: number, line: number) => (METRICS[metric].lowerIsWorse ? value < line : value > line);
  let total = 0;
  let severe = 0;
  let firing = false;
  let counted = false;
  for (const value of weekSeries(metric)) {
    if (!worse(value, warning)) {
      firing = false;
      continue;
    }
    if (!firing) {
      firing = true;
      counted = false;
      total += 1;
    }
    if (!counted && worse(value, critical)) {
      counted = true;
      severe += 1;
    }
  }
  return { total, severe };
}

/** 告警前后 60 分钟的指标曲线。 */
export function alertSeries(alert: AlertRecord) {
  const { from, usual, peak, startIndex, endIndex, linear } = alert.curve;
  const [hour, minute] = from.split(":").map(Number);
  const labels = Array.from({ length: 61 }, (_, index) => {
    const total = hour * 60 + minute + index;
    return `${String(Math.floor(total / 60) % 24).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
  });
  const data = labels.map((_, index) => {
    if (linear) return Math.max(0, index - (60 - peak));
    const raised = index >= startIndex - 5 && (endIndex === undefined || index < endIndex);
    const ratio = raised ? Math.min(1, (index - startIndex + 6) / 8) : 0;
    const jitter = index === 60 && endIndex === undefined ? 0 : (noise(index + peak) - 0.5) * (peak - usual) * 0.14;
    return round(Math.max(0, usual + (peak - usual) * ratio + jitter));
  });
  return { labels, data };
}

/** 平台运行的智能体，能看到实例和资源。 */
export const PLATFORM_AGENTS = [
  { agentId: "claw-risk-review", availability: 97.2, failRate: 18.4, p95: 12.6, instances: 6, cpu: 71, memory: 78 },
  { agentId: "claw-ops-watch", availability: 99.98, failRate: 0.6, p95: 4.1, instances: 4, cpu: 38, memory: 52 },
  { agentId: "claw-office-assist", availability: 99.95, failRate: 1.1, p95: 5.3, instances: 9, cpu: 46, memory: 61 },
  { agentId: "claw-research-pm", availability: 99.9, failRate: 1.8, p95: 7.2, instances: 5, cpu: 55, memory: 64 },
  { agentId: "claw-scientific-research", availability: 99.93, failRate: 1.4, p95: 8.8, instances: 2, cpu: 39, memory: 47 },
  { agentId: "multi-agent-scientific-research", availability: 99.92, failRate: 2.3, p95: 18.5, instances: 3, cpu: 62, memory: 70 },
  { agentId: "hosted-tender", availability: 99.96, failRate: 0.9, p95: 9.8, instances: 2, cpu: 41, memory: 58 },
];

/** 跑在平台外面的智能体，只看得到连接和平台经手的调用。 */
export const EXTERNAL_AGENTS: {
  agentId: string;
  link: string;
  ok: boolean;
  lastSeen: string;
  failRate?: number;
  p95?: number;
}[] = [
  { agentId: "cli-code", link: "掉线", ok: false, lastSeen: "07:52" },
  { agentId: "cli-deploy", link: "在线", ok: true, lastSeen: "14:29", failRate: 1.2, p95: 42 },
  { agentId: "a2a-supplier", link: "可达", ok: true, lastSeen: "14:29", failRate: 2.1, p95: 6.8 },
  { agentId: "api-ticket", link: "可达", ok: true, lastSeen: "14:30", failRate: 0.7, p95: 1.4 },
];

export const HOUR_LABELS = Array.from({ length: 13 }, (_, index) => {
  const total = 13 * 60 + 30 + index * 5;
  return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
});
export const FAIL_RATE_TREND = [1.4, 1.6, 1.3, 1.5, 1.2, 1.6, 1.5, 2.8, 3.9, 4.4, 4.1, 3.8, 3.6];
export const P95_TREND = [7.6, 7.9, 7.5, 7.8, 7.7, 8.0, 8.1, 9.6, 10.2, 9.9, 9.6, 9.3, 9.1];
export const OVERHEAD_TREND = [0.9, 0.9, 1.0, 0.9, 1.0, 1.0, 1.2, 2.6, 3.1, 2.9, 2.7, 2.5, 2.4];
