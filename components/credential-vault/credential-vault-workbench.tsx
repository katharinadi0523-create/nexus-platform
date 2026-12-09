"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  CheckCircle2,
  EyeOff,
  Globe,
  KeyRound,
  Lock,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Shrimp,
  Terminal,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { clawHubList } from "@/lib/mock/claw-hub-next";
import {
  getClawName,
  useCredentialVault,
  validateEnvKey,
  type CredentialAuditAction,
  type CredentialInjectionMode,
  type CredentialItem,
  type CredentialStatus,
  type CredentialValueType,
} from "@/lib/mock/credential-vault";
import { cn } from "@/lib/utils";

type VaultTab = "credentials" | "security-audit";

const ACTION_BADGE_MAP: Record<
  CredentialAuditAction,
  { label: string; className: string }
> = {
  inject: {
    label: "动态注入",
    className: "bg-blue-50 text-blue-700 border-blue-200",
  },
  scrub_hit: {
    label: "脱敏拦截",
    className: "bg-amber-50 text-amber-700 border-amber-200",
  },
  egress_block: {
    label: "出网阻断",
    className: "bg-rose-50 text-rose-700 border-rose-200",
  },
  rotate: {
    label: "密钥轮换",
    className: "bg-indigo-50 text-indigo-700 border-indigo-200",
  },
  bind: {
    label: "授权绑定",
    className: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
  unbind: {
    label: "收回授权",
    className: "bg-slate-100 text-slate-600 border-slate-200",
  },
  create: {
    label: "新增凭证",
    className: "bg-sky-50 text-sky-700 border-sky-200",
  },
};

const INJECTION_MODE_META: Record<
  CredentialInjectionMode,
  { label: string; shortLabel: string; badgeClass: string }
> = {
  sandbox_env: {
    label: "方案 1：Sandbox ENV 动态注入",
    shortLabel: "Sandbox ENV",
    badgeClass: "bg-blue-50 text-blue-700 border-blue-200",
  },
  host_proxy: {
    label: "方案 2：Host 侧代理注入（二期演进）",
    shortLabel: "Host Proxy · 预留",
    badgeClass: "bg-slate-100 text-slate-600 border-slate-200",
  },
};

export function CredentialVaultWorkbench() {
  const {
    credentials,
    auditLogs,
    policy,
    addCredential,
    rotateCredentialValue,
    toggleCredentialStatus,
    setCredentialClaws,
    deleteCredential,
    updatePolicy,
    resetDemoData,
  } = useCredentialVault();

  const [activeTab, setActiveTab] = useState<VaultTab>("credentials");

  // Filters for credentials list
  const [query, setQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState<"all" | CredentialValueType>("all");
  const [statusFilter, setStatusFilter] = useState<"all" | CredentialStatus>("all");
  const [clawFilter, setClawFilter] = useState<string>("all");

  // Filters for audit logs
  const [auditQuery, setAuditQuery] = useState("");
  const [auditActionFilter, setAuditActionFilter] = useState<"all" | CredentialAuditAction>("all");

  // Create Dialog
  const [createOpen, setCreateOpen] = useState(false);
  const [createForm, setCreateForm] = useState<{
    envKey: string;
    valueType: CredentialValueType;
    rawValue: string;
    skillName: string;
    egressHost: string;
    injectionMode: CredentialInjectionMode;
    boundClawIds: string[];
    description: string;
  }>({
    envKey: "",
    valueType: "secret",
    rawValue: "",
    skillName: "",
    egressHost: "",
    injectionMode: "sandbox_env",
    boundClawIds: [],
    description: "",
  });
  const [createError, setCreateError] = useState<string | null>(null);

  // Rotate / Update Value Dialog
  const [rotateTarget, setRotateTarget] = useState<CredentialItem | null>(null);
  const [rotateValue, setRotateValue] = useState("");
  const [rotateError, setRotateError] = useState<string | null>(null);

  // Authorize Claws Dialog
  const [authTarget, setAuthTarget] = useState<CredentialItem | null>(null);
  const [authSelectedClawIds, setAuthSelectedClawIds] = useState<string[]>([]);
  const [authClawSearch, setAuthClawSearch] = useState("");

  // Detail Dialog
  const [detailTargetId, setDetailTargetId] = useState<string | null>(null);

  // Delete Confirm Dialog
  const [deleteTarget, setDeleteTarget] = useState<CredentialItem | null>(null);

  const detailTarget = useMemo(
    () => credentials.find((item) => item.id === detailTargetId) ?? null,
    [credentials, detailTargetId]
  );

  const stats = useMemo(() => {
    const enabledCount = credentials.filter((c) => c.status === "enabled").length;
    const linkedClawSet = new Set<string>();
    let totalScrubHits = 0;
    for (const cred of credentials) {
      for (const cid of cred.boundClawIds) linkedClawSet.add(cid);
      totalScrubHits += cred.scrubHitCount;
    }
    return {
      total: credentials.length,
      enabledCount,
      linkedClawCount: linkedClawSet.size,
      totalScrubHits,
    };
  }, [credentials]);

  const filteredCredentials = useMemo(() => {
    const q = query.trim().toLowerCase();
    return credentials.filter((item) => {
      if (typeFilter !== "all" && item.valueType !== typeFilter) return false;
      if (statusFilter !== "all" && item.status !== statusFilter) return false;
      if (clawFilter !== "all" && !item.boundClawIds.includes(clawFilter)) return false;
      if (!q) return true;
      const clawNames = item.boundClawIds.map((id) => getClawName(id)).join(" ");
      return `${item.envKey} ${item.skillName} ${item.egressHost} ${item.description} ${clawNames}`
        .toLowerCase()
        .includes(q);
    });
  }, [credentials, query, typeFilter, statusFilter, clawFilter]);

  const filteredAuditLogs = useMemo(() => {
    const q = auditQuery.trim().toLowerCase();
    return auditLogs.filter((log) => {
      if (auditActionFilter !== "all" && log.action !== auditActionFilter) return false;
      if (!q) return true;
      return `${log.envKey} ${log.clawName} ${log.skillName} ${log.runId} ${log.detail}`
        .toLowerCase()
        .includes(q);
    });
  }, [auditLogs, auditQuery, auditActionFilter]);

  const filteredAuthClaws = useMemo(() => {
    const q = authClawSearch.trim().toLowerCase();
    if (!q) return clawHubList;
    return clawHubList.filter((claw) =>
      `${claw.name} ${claw.type} ${claw.scene} ${claw.owner}`.toLowerCase().includes(q)
    );
  }, [authClawSearch]);

  const handleOpenCreate = () => {
    setCreateForm({
      envKey: "",
      valueType: "secret",
      rawValue: "",
      skillName: "",
      egressHost: "",
      injectionMode: policy.defaultInjectionMode,
      boundClawIds: [],
      description: "",
    });
    setCreateError(null);
    setCreateOpen(true);
  };

  const handleSubmitCreate = () => {
    const res = addCredential(createForm);
    if (!res.ok) {
      setCreateError(res.error ?? "创建失败");
      return;
    }
    setCreateOpen(false);
    toast.success(
      createForm.valueType === "secret"
        ? `凭证 ${createForm.envKey.trim()} 已加密入库（写后不可回显）`
        : `环境变量 ${createForm.envKey.trim()} 已创建`
    );
  };

  const handleOpenRotate = (item: CredentialItem) => {
    setRotateTarget(item);
    setRotateValue("");
    setRotateError(null);
  };

  const handleSubmitRotate = () => {
    if (!rotateTarget) return;
    const res = rotateCredentialValue(rotateTarget.id, rotateValue);
    if (!res.ok) {
      setRotateError(res.error ?? "更新失败");
      return;
    }
    toast.success(`「${rotateTarget.envKey}」已加密更新，下次工具执行自动生效，无需重启沙盒`);
    setRotateTarget(null);
    setRotateValue("");
  };

  const handleOpenAuthorize = (item: CredentialItem) => {
    setAuthTarget(item);
    setAuthSelectedClawIds(item.boundClawIds);
    setAuthClawSearch("");
  };

  const handleSubmitAuthorize = () => {
    if (!authTarget) return;
    setCredentialClaws(authTarget.id, authSelectedClawIds);
    toast.success(`已更新「${authTarget.envKey}」的 Claw 注入授权（共 ${authSelectedClawIds.length} 个）`);
    setAuthTarget(null);
  };

  const handleConfirmDelete = () => {
    if (!deleteTarget) return;
    deleteCredential(deleteTarget.id);
    toast.success(`已删除凭证「${deleteTarget.envKey}」`);
    if (detailTargetId === deleteTarget.id) {
      setDetailTargetId(null);
    }
    setDeleteTarget(null);
  };

  const liveEnvKeyHint = useMemo(() => {
    if (!createForm.envKey.trim()) return null;
    return validateEnvKey(createForm.envKey);
  }, [createForm.envKey]);

  return (
    <div className="min-h-full bg-white">
      {/* Top Header */}
      <div className="border-b border-slate-200 bg-white px-6 py-5 lg:px-8">
        <div className="mx-auto flex max-w-6xl flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-xl font-semibold tracking-tight text-slate-900">凭证库</h1>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-blue-200 bg-blue-50 px-2.5 py-0.5 text-xs font-medium text-blue-700">
                <Shrimp className="h-3.5 w-3.5" />
                仅联动 Claw 智能体
              </span>
            </div>
            <p className="text-sm text-slate-500">
              集中加密托管 Claw 执行 Skill 所需的外部 API 密钥与环境变量，运行时动态注入沙盒并自动脱敏（区别于“业务管理 → API Key管理”的平台入站鉴权）。
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="gap-1.5 text-slate-600"
            onClick={() => {
              resetDemoData();
              toast.success("已重置为默认示例凭证与审计记录");
            }}
          >
            <RotateCcw className="h-3.5 w-3.5" />
            重置示例数据
          </Button>
        </div>
      </div>

      {/* Main Content */}
      <div className="px-6 py-7 lg:px-8">
        <div className="mx-auto max-w-6xl space-y-6">
          {/* Tabs */}
          <div className="border-b border-slate-200">
            <nav aria-label="凭证库模块切换" className="flex gap-7">
              <button
                type="button"
                onClick={() => setActiveTab("credentials")}
                aria-current={activeTab === "credentials" ? "page" : undefined}
                className={cn(
                  "relative -mb-px inline-flex items-center gap-2 border-b-2 px-1 pb-3 text-sm font-medium transition-colors",
                  activeTab === "credentials"
                    ? "border-blue-600 text-blue-700"
                    : "border-transparent text-slate-500 hover:text-slate-800"
                )}
              >
                <KeyRound className="h-3.5 w-3.5" />
                凭证列表
                <span className="rounded-full bg-slate-100 px-1.5 py-0.5 text-xs text-slate-600">
                  {credentials.length}
                </span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("security-audit")}
                aria-current={activeTab === "security-audit" ? "page" : undefined}
                className={cn(
                  "relative -mb-px inline-flex items-center gap-2 border-b-2 px-1 pb-3 text-sm font-medium transition-colors",
                  activeTab === "security-audit"
                    ? "border-blue-600 text-blue-700"
                    : "border-transparent text-slate-500 hover:text-slate-800"
                )}
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                安全防护与注入审计
                <span className="rounded-full bg-slate-100 px-1.5 py-0.5 text-xs text-slate-600">
                  {auditLogs.length}
                </span>
              </button>
            </nav>
          </div>

          {activeTab === "credentials" ? (
            <>
              {/* 3-Column Security Status Strip */}
              <div className="grid gap-4 md:grid-cols-3">
                <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                  <div className="flex items-center gap-2 text-sm font-medium text-slate-900">
                    <Lock className="h-4 w-4 text-blue-600" />
                    加密存储 · 写后不可回显
                  </div>
                  <p className="mt-1.5 text-xs leading-5 text-slate-500">
                    复用 AES-256-GCM 密文落库，创建或轮换后任何人无法查看明文，杜绝 `SKILL.md` 或代码硬编码。
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                  <div className="flex items-center gap-2 text-sm font-medium text-slate-900">
                    <Terminal className="h-4 w-4 text-blue-600" />
                    动态注入 · 无需重启沙盒
                  </div>
                  <p className="mt-1.5 text-xs leading-5 text-slate-500">
                    每次 `ExecuteSandboxCommand` 实时注入子进程 `cmd.Env`，新增或轮换凭证即时对复用中的沙盒生效。
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                  <div className="flex items-center justify-between gap-2 text-sm font-medium text-slate-900">
                    <span className="inline-flex items-center gap-2">
                      <ShieldCheck className="h-4 w-4 text-emerald-600" />
                      运行时防护
                    </span>
                    <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700">
                      {stats.enabledCount} 启用 / {stats.linkedClawCount} Claw
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs leading-5 text-slate-500">
                    输出脱敏：{policy.secretScrubbingEnabled ? "已开启" : "已关闭"} · 出网白名单：
                    {policy.egressAllowlistEnabled ? "已开启" : "已关闭"} · 累计脱敏拦截 {stats.totalScrubHits} 次
                  </p>
                </div>
              </div>

              {/* Credentials Table Card */}
              <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
                {/* Filter & Action Toolbar */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-4">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <div className="relative">
                      <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      <Input
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        placeholder="搜索环境变量、Skill、Host 或 Claw"
                        className="h-9 w-64 pl-9 text-sm"
                      />
                    </div>
                    <Select
                      value={typeFilter}
                      onValueChange={(value) => setTypeFilter(value as "all" | CredentialValueType)}
                      className="h-9 w-32 text-sm"
                      ariaLabel="按凭证类型筛选"
                      options={[
                        { value: "all", label: "全部类型" },
                        { value: "secret", label: "密钥 Secret" },
                        { value: "plain", label: "普通变量" },
                      ]}
                    />
                    <Select
                      value={statusFilter}
                      onValueChange={(value) => setStatusFilter(value as "all" | CredentialStatus)}
                      className="h-9 w-30 text-sm"
                      ariaLabel="按启用状态筛选"
                      options={[
                        { value: "all", label: "全部状态" },
                        { value: "enabled", label: "已启用" },
                        { value: "disabled", label: "已停用" },
                      ]}
                    />
                    <Select
                      value={clawFilter}
                      onValueChange={setClawFilter}
                      className="h-9 w-44 text-sm"
                      ariaLabel="按授权 Claw 筛选"
                      options={[
                        { value: "all", label: "全部 Claw" },
                        ...clawHubList.map((claw) => ({ value: claw.id, label: claw.name })),
                      ]}
                    />
                  </div>
                  <Button
                    type="button"
                    onClick={handleOpenCreate}
                    className="h-9 gap-1.5 bg-[#184ff2] text-white hover:bg-[#1442cc]"
                  >
                    <Plus className="h-4 w-4" />
                    新增凭证
                  </Button>
                </div>

                {/* Table */}
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[980px] border-collapse text-left">
                    <thead className="bg-slate-50 text-xs font-medium text-slate-500">
                      <tr>
                        <th className="px-5 py-3">环境变量名 / 关联 Skill</th>
                        <th className="px-4 py-3">值状态（保密性）</th>
                        <th className="px-4 py-3">注入方式与出网白名单</th>
                        <th className="px-4 py-3">已授权 Claw</th>
                        <th className="px-4 py-3">状态</th>
                        <th className="px-4 py-3">更新时间</th>
                        <th className="px-5 py-3 text-right">操作</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredCredentials.map((item) => {
                        const modeMeta = INJECTION_MODE_META[item.injectionMode];
                        return (
                          <tr key={item.id} className="align-top hover:bg-slate-50/70">
                            <td className="px-5 py-4">
                              <div className="flex flex-col gap-1">
                                <div className="flex items-center gap-2">
                                  <code className="rounded bg-slate-100 px-2 py-0.5 font-mono text-[13px] font-semibold text-slate-900">
                                    {item.envKey}
                                  </code>
                                  {item.scrubHitCount > 0 ? (
                                    <span
                                      className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-700"
                                      title="运行时输出脱敏命中次数"
                                    >
                                      脱敏 {item.scrubHitCount}
                                    </span>
                                  ) : null}
                                </div>
                                <div className="text-xs text-slate-500">
                                  Skill: <span className="font-medium text-slate-700">{item.skillName}</span>
                                </div>
                              </div>
                            </td>

                            <td className="px-4 py-4">
                              {item.valueType === "secret" ? (
                                <div className="space-y-1">
                                  <div className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 font-mono text-xs text-slate-700">
                                    <Lock className="h-3 w-3 text-slate-400" />
                                    {item.maskedPreview}
                                  </div>
                                  <div className="flex items-center gap-1 text-[11px] text-slate-400">
                                    <EyeOff className="h-3 w-3" />
                                    写入后不可查看明文
                                  </div>
                                </div>
                              ) : (
                                <div className="space-y-1">
                                  <code className="block max-w-[210px] truncate rounded border border-slate-200 bg-white px-2 py-0.5 font-mono text-xs text-slate-700">
                                    {item.plainValue || item.maskedPreview}
                                  </code>
                                  <div className="text-[11px] text-slate-400">普通环境变量（非密钥）</div>
                                </div>
                              )}
                            </td>

                            <td className="px-4 py-4">
                              <div className="space-y-1.5">
                                <span
                                  className={cn(
                                    "inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium",
                                    modeMeta.badgeClass
                                  )}
                                >
                                  {modeMeta.shortLabel}
                                </span>
                                <div className="flex items-center gap-1 text-xs text-slate-600">
                                  <Globe className="h-3.5 w-3.5 text-slate-400" />
                                  <span className="font-mono">{item.egressHost}</span>
                                </div>
                              </div>
                            </td>

                            <td className="px-4 py-4">
                              {item.boundClawIds.length === 0 ? (
                                <button
                                  type="button"
                                  onClick={() => handleOpenAuthorize(item)}
                                  className="text-xs text-slate-400 underline-offset-2 hover:text-blue-600 hover:underline"
                                >
                                  暂未授权 · 点击分配
                                </button>
                              ) : (
                                <div className="flex max-w-[220px] flex-wrap gap-1.5">
                                  {item.boundClawIds.map((clawId) => (
                                    <Link
                                      key={clawId}
                                      href={`/claw-hub-next/claws/${clawId}?section=credentials`}
                                      className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-0.5 text-xs text-slate-700 transition-colors hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700"
                                      title="前往该 Claw 的凭证面板"
                                    >
                                      {getClawName(clawId)}
                                      <ArrowUpRight className="h-3 w-3 text-slate-400" />
                                    </Link>
                                  ))}
                                </div>
                              )}
                            </td>

                            <td className="px-4 py-4">
                              <span
                                className={cn(
                                  "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium",
                                  item.status === "enabled"
                                    ? "bg-emerald-50 text-emerald-700"
                                    : "bg-slate-100 text-slate-500"
                                )}
                              >
                                <span
                                  className={cn(
                                    "h-1.5 w-1.5 rounded-full",
                                    item.status === "enabled" ? "bg-emerald-500" : "bg-slate-400"
                                  )}
                                />
                                {item.status === "enabled" ? "已启用" : "已停用"}
                              </span>
                            </td>

                            <td className="px-4 py-4 text-xs text-slate-600">
                              <div>{item.updatedAt}</div>
                              <div className="mt-1 text-[11px] text-slate-400">创建人：{item.creator}</div>
                            </td>

                            <td className="px-5 py-4">
                              <div className="flex justify-end gap-2.5 text-xs font-medium whitespace-nowrap">
                                <button
                                  type="button"
                                  onClick={() => handleOpenRotate(item)}
                                  className="text-blue-600 hover:text-blue-700"
                                >
                                  {item.valueType === "secret" ? "轮换值" : "修改值"}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleOpenAuthorize(item)}
                                  className="text-blue-600 hover:text-blue-700"
                                >
                                  授权 Claw
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setDetailTargetId(item.id)}
                                  className="text-slate-600 hover:text-slate-900"
                                >
                                  详情
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    toggleCredentialStatus(item.id);
                                    toast.success(
                                      item.status === "enabled"
                                        ? `已停用「${item.envKey}」，下次执行将不再注入`
                                        : `已启用「${item.envKey}」`
                                    );
                                  }}
                                  className="text-slate-600 hover:text-slate-900"
                                >
                                  {item.status === "enabled" ? "停用" : "启用"}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setDeleteTarget(item)}
                                  className="text-rose-600 hover:text-rose-700"
                                  aria-label={`删除 ${item.envKey}`}
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                      {filteredCredentials.length === 0 ? (
                        <tr>
                          <td colSpan={7} className="px-5 py-12 text-center text-sm text-slate-500">
                            没有找到匹配的凭证，可调整筛选条件或点击右上角「新增凭证」。
                          </td>
                        </tr>
                      ) : null}
                    </tbody>
                  </table>
                </div>

                <div className="flex items-center justify-between border-t border-slate-100 px-5 py-3 text-xs text-slate-500">
                  <span>共 {filteredCredentials.length} 项凭证</span>
                  <span>提示：点击已授权 Claw 标签可直接跳转对应 Claw 详情的「凭证」面板</span>
                </div>
              </section>
            </>
          ) : (
            /* Tab 2: Security Protection & Injection Audit */
            <div className="space-y-6">
              <div className="grid gap-4 lg:grid-cols-3">
                {/* Policy 1: Secret Scrubbing */}
                <div className="rounded-xl border border-slate-200 bg-white p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                        <ShieldAlert className="h-4 w-4 text-amber-600" />
                        输出脱敏（Secret Scrubbing）
                      </div>
                      <p className="mt-1 text-xs leading-5 text-slate-500">
                        在 `tools/lifecycle.go` 返回结果前拦截清洗，防范 Prompt Injection 诱导执行 `env` 或 `echo $KEY`。
                      </p>
                    </div>
                    <Switch
                      checked={policy.secretScrubbingEnabled}
                      onCheckedChange={(checked) => {
                        updatePolicy({ secretScrubbingEnabled: checked });
                        toast.success(checked ? "已开启运行时输出脱敏" : "已关闭运行时输出脱敏（不建议）");
                      }}
                      aria-label="开启输出脱敏"
                    />
                  </div>
                  <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                    <span className="text-xs text-slate-600">同时清洗 Base64 / URL 编码变体</span>
                    <Switch
                      checked={policy.scrubEncodedVariants}
                      disabled={!policy.secretScrubbingEnabled}
                      onCheckedChange={(checked) =>
                        updatePolicy({ scrubEncodedVariants: checked })
                      }
                      aria-label="清洗编码变体"
                    />
                  </div>
                </div>

                {/* Policy 2: Egress Allowlist */}
                <div className="rounded-xl border border-slate-200 bg-white p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                        <Globe className="h-4 w-4 text-blue-600" />
                        出网白名单（Egress Allowlist）
                      </div>
                      <p className="mt-1 text-xs leading-5 text-slate-500">
                        由 `sandboxmanager/network_policy.go` 控制沙盒仅可访问已绑定凭证声明的 `API_HOST`，防止密钥外传。
                      </p>
                    </div>
                    <Switch
                      checked={policy.egressAllowlistEnabled}
                      onCheckedChange={(checked) => {
                        updatePolicy({ egressAllowlistEnabled: checked });
                        toast.success(checked ? "已开启沙盒出网白名单" : "已关闭沙盒出网白名单");
                      }}
                      aria-label="开启出网白名单"
                    />
                  </div>
                  <div className="mt-4 border-t border-slate-100 pt-3 text-xs text-slate-500">
                    当前策略：{policy.egressAllowlistEnabled ? "严格按凭证 Egress Host 放行" : "仅基础隔离策略"}
                  </div>
                </div>

                {/* Policy 3: Injection Mode Evolution */}
                <div className="rounded-xl border border-slate-200 bg-white p-5">
                  <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                    <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                    注入架构演进路线
                  </div>
                  <div className="mt-2.5 space-y-2 text-xs leading-5 text-slate-600">
                    <div className="rounded-lg border border-blue-200 bg-blue-50/70 px-3 py-2">
                      <div className="font-medium text-blue-800">一期默认：方案 1 Sandbox ENV 动态注入</div>
                      <div className="text-blue-700/80">子进程注入 `cmd.Env`，配合输出脱敏与出网白名单最快落地。</div>
                    </div>
                    <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2">
                      <div className="font-medium text-slate-800">二期演进：方案 2 Host 侧代理注入</div>
                      <div className="text-slate-500">Secret-less 沙盒，真实密钥留宿主机 Egress Proxy，抗劫持最高级。</div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Audit Logs Table */}
              <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-4">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <div className="relative">
                      <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      <Input
                        value={auditQuery}
                        onChange={(e) => setAuditQuery(e.target.value)}
                        placeholder="搜索环境变量、Claw、RunID 或事件详情"
                        className="h-9 w-72 pl-9 text-sm"
                      />
                    </div>
                    <Select
                      value={auditActionFilter}
                      onValueChange={(value) =>
                        setAuditActionFilter(value as "all" | CredentialAuditAction)
                      }
                      className="h-9 w-36 text-sm"
                      ariaLabel="按事件类型筛选"
                      options={[
                        { value: "all", label: "全部事件" },
                        { value: "inject", label: "动态注入" },
                        { value: "scrub_hit", label: "脱敏拦截" },
                        { value: "egress_block", label: "出网阻断" },
                        { value: "rotate", label: "密钥轮换" },
                        { value: "bind", label: "授权绑定" },
                        { value: "unbind", label: "收回授权" },
                        { value: "create", label: "新增凭证" },
                      ]}
                    />
                  </div>
                  <div className="text-xs text-slate-500">
                    共 {filteredAuditLogs.length} 条审计记录
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full min-w-[920px] border-collapse text-left">
                    <thead className="bg-slate-50 text-xs font-medium text-slate-500">
                      <tr>
                        <th className="px-5 py-3">时间</th>
                        <th className="px-4 py-3">事件类型</th>
                        <th className="px-4 py-3">环境变量 / Skill</th>
                        <th className="px-4 py-3">关联 Claw</th>
                        <th className="px-4 py-3">Run ID</th>
                        <th className="px-5 py-3">详情与防护动作</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredAuditLogs.map((log) => {
                        const badge = ACTION_BADGE_MAP[log.action];
                        return (
                          <tr key={log.id} className="align-top hover:bg-slate-50/70">
                            <td className="px-5 py-3.5 text-xs whitespace-nowrap text-slate-600">
                              {log.timestamp}
                            </td>
                            <td className="px-4 py-3.5 whitespace-nowrap">
                              <span
                                className={cn(
                                  "inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium",
                                  badge.className
                                )}
                              >
                                {badge.label}
                              </span>
                            </td>
                            <td className="px-4 py-3.5">
                              <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs font-medium text-slate-900">
                                {log.envKey}
                              </code>
                              <div className="mt-1 text-[11px] text-slate-500">{log.skillName}</div>
                            </td>
                            <td className="px-4 py-3.5 text-xs whitespace-nowrap">
                              {log.clawId !== "-" ? (
                                <Link
                                  href={`/claw-hub-next/claws/${log.clawId}?section=credentials`}
                                  className="inline-flex items-center gap-1 font-medium text-blue-600 hover:underline"
                                >
                                  {log.clawName}
                                  <ArrowUpRight className="h-3 w-3" />
                                </Link>
                              ) : (
                                <span className="text-slate-500">{log.clawName}</span>
                              )}
                            </td>
                            <td className="px-4 py-3.5 font-mono text-xs text-slate-500">
                              {log.runId}
                            </td>
                            <td className="px-5 py-3.5 text-xs leading-5 text-slate-600">
                              {log.detail}
                            </td>
                          </tr>
                        );
                      })}
                      {filteredAuditLogs.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="px-5 py-12 text-center text-sm text-slate-500">
                            暂无匹配的审计记录
                          </td>
                        </tr>
                      ) : null}
                    </tbody>
                  </table>
                </div>
              </section>
            </div>
          )}
        </div>
      </div>

      {/* Create Credential Dialog */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-[580px]">
          <DialogHeader>
            <DialogTitle>新增凭证</DialogTitle>
            <DialogDescription>
              凭证加密存储后将按授权动态注入 Claw 沙盒进程，用于 Skill 读取环境变量（写后不可明文查看）。
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-1">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="create-env-key">
                  环境变量名称 <span className="text-rose-500">*</span>
                </Label>
                <Input
                  id="create-env-key"
                  value={createForm.envKey}
                  onChange={(e) =>
                    setCreateForm((prev) => ({ ...prev, envKey: e.target.value.toUpperCase() }))
                  }
                  placeholder="例如：OPENWEATHER_API_KEY"
                  className="font-mono text-sm"
                />
                {liveEnvKeyHint ? (
                  <p className="text-[11px] text-rose-600">{liveEnvKeyHint}</p>
                ) : (
                  <p className="text-[11px] text-slate-400">
                    建议带 Skill 前缀（如 `STRIPE_API_KEY`），避免多 Skill 冲突
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label>值类型</Label>
                <Select
                  ariaLabel="值类型"
                  value={createForm.valueType}
                  onValueChange={(value) =>
                    setCreateForm((prev) => ({
                      ...prev,
                      valueType: value as CredentialValueType,
                    }))
                  }
                  options={[
                    { value: "secret", label: "密钥 Secret（AES-GCM 加密 · 不可回显）" },
                    { value: "plain", label: "普通环境变量（如 API_HOST）" },
                  ]}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="create-raw-value">
                凭证值 <span className="text-rose-500">*</span>
              </Label>
              <Textarea
                id="create-raw-value"
                rows={3}
                value={createForm.rawValue}
                onChange={(e) =>
                  setCreateForm((prev) => ({ ...prev, rawValue: e.target.value }))
                }
                placeholder={
                  createForm.valueType === "secret"
                    ? "输入密钥明文，开头和结尾的空白将会被自动忽略；保存后仅展示脱敏指纹"
                    : "输入普通变量值，例如 https://api.petstore.io/v1"
                }
                className="font-mono text-xs"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="create-skill-name">关联 Skill 标识</Label>
                <Input
                  id="create-skill-name"
                  value={createForm.skillName}
                  onChange={(e) =>
                    setCreateForm((prev) => ({ ...prev, skillName: e.target.value }))
                  }
                  placeholder="例如：weather-forecast"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="create-egress-host">出网白名单 Host</Label>
                <Input
                  id="create-egress-host"
                  value={createForm.egressHost}
                  onChange={(e) =>
                    setCreateForm((prev) => ({ ...prev, egressHost: e.target.value }))
                  }
                  placeholder="例如：api.openweathermap.org"
                  className="font-mono text-sm"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>运行时注入方案</Label>
              <Select
                ariaLabel="运行时注入方案"
                value={createForm.injectionMode}
                onValueChange={(value) =>
                  setCreateForm((prev) => ({
                    ...prev,
                    injectionMode: value as CredentialInjectionMode,
                  }))
                }
                options={[
                  {
                    value: "sandbox_env",
                    label: "方案 1：Sandbox ENV 动态注入（推荐 · 一期默认）",
                  },
                  {
                    value: "host_proxy",
                    label: "方案 2：Host 侧 Egress Proxy 代理注入（二期演进 · Secret-less）",
                  },
                ]}
              />
            </div>

            <div className="space-y-2">
              <Label>授权使用的 Claw（可多选，仅联动 Claw）</Label>
              <div className="grid max-h-36 grid-cols-2 gap-2 overflow-y-auto rounded-lg border border-slate-200 bg-slate-50/50 p-3">
                {clawHubList.map((claw) => {
                  const checked = createForm.boundClawIds.includes(claw.id);
                  return (
                    <label
                      key={claw.id}
                      className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-xs hover:bg-white"
                    >
                      <Checkbox
                        checked={checked}
                        onCheckedChange={(next) => {
                          setCreateForm((prev) => ({
                            ...prev,
                            boundClawIds: next
                              ? [...prev.boundClawIds, claw.id]
                              : prev.boundClawIds.filter((id) => id !== claw.id),
                          }));
                        }}
                      />
                      <span className="truncate font-medium text-slate-700">{claw.name}</span>
                    </label>
                  );
                })}
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="create-description">用途说明（可选）</Label>
              <Textarea
                id="create-description"
                rows={2}
                value={createForm.description}
                onChange={(e) =>
                  setCreateForm((prev) => ({ ...prev, description: e.target.value }))
                }
                placeholder="输入简短描述，方便团队理解该凭证用途"
              />
            </div>

            {createError ? (
              <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
                {createError}
              </div>
            ) : null}
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>
              取消
            </Button>
            <Button
              type="button"
              onClick={handleSubmitCreate}
              className="bg-[#184ff2] text-white hover:bg-[#1442cc]"
            >
              确认加密保存
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Rotate / Update Value Dialog */}
      <Dialog open={Boolean(rotateTarget)} onOpenChange={(open) => !open && setRotateTarget(null)}>
        <DialogContent className="sm:max-w-[480px]">
          <DialogHeader>
            <DialogTitle>
              {rotateTarget?.valueType === "secret" ? "轮换密钥值" : "修改环境变量值"}
            </DialogTitle>
            <DialogDescription>
              环境变量 <code className="font-mono font-semibold">{rotateTarget?.envKey}</code>{" "}
              {rotateTarget?.valueType === "secret"
                ? "不支持查看历史明文；提交新值将覆盖密文，并在下次命令执行时热注入生效（无需重启沙盒）。"
                : "修改后将在下次沙盒命令执行时立即带入新值。"}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 py-1">
            {rotateTarget?.valueType === "secret" ? (
              <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-600">
                当前指纹：<code className="font-mono">{rotateTarget.maskedPreview}</code>
              </div>
            ) : null}
            <div className="space-y-1.5">
              <Label htmlFor="rotate-value-input">新值（自动忽略首尾空白）</Label>
              <Textarea
                id="rotate-value-input"
                rows={3}
                value={rotateValue}
                onChange={(e) => setRotateValue(e.target.value)}
                placeholder={
                  rotateTarget?.valueType === "secret"
                    ? "输入新的 API Key / Token"
                    : "输入新的变量值"
                }
                className="font-mono text-xs"
              />
            </div>
            {rotateError ? (
              <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
                {rotateError}
              </div>
            ) : null}
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setRotateTarget(null)}>
              取消
            </Button>
            <Button
              type="button"
              onClick={handleSubmitRotate}
              className="gap-1.5 bg-[#184ff2] text-white hover:bg-[#1442cc]"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              确认覆盖保存
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Authorize Claws Dialog */}
      <Dialog open={Boolean(authTarget)} onOpenChange={(open) => !open && setAuthTarget(null)}>
        <DialogContent className="sm:max-w-[520px]">
          <DialogHeader>
            <DialogTitle>授权 Claw 使用凭证</DialogTitle>
            <DialogDescription>
              选择允许注入 <code className="font-mono font-semibold">{authTarget?.envKey}</code>{" "}
              的 Claw 智能体，保存后与对应 Claw 详情页的「凭证」面板双向同步。
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 py-1">
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <Input
                value={authClawSearch}
                onChange={(e) => setAuthClawSearch(e.target.value)}
                placeholder="筛选 Claw 名称或场景"
                className="h-9 pl-9 text-sm"
              />
            </div>
            <div className="max-h-64 divide-y divide-slate-100 overflow-y-auto rounded-lg border border-slate-200">
              {filteredAuthClaws.map((claw) => {
                const checked = authSelectedClawIds.includes(claw.id);
                return (
                  <label
                    key={claw.id}
                    className="flex cursor-pointer items-center justify-between gap-3 px-3.5 py-2.5 hover:bg-slate-50"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <Checkbox
                        checked={checked}
                        onCheckedChange={(next) => {
                          setAuthSelectedClawIds((prev) =>
                            next ? [...prev, claw.id] : prev.filter((id) => id !== claw.id)
                          );
                        }}
                      />
                      <div className="min-w-0">
                        <div className="truncate text-sm font-medium text-slate-900">
                          {claw.name}
                        </div>
                        <div className="truncate text-xs text-slate-500">
                          {claw.scene} · {claw.owner}
                        </div>
                      </div>
                    </div>
                    <span className="shrink-0 rounded bg-slate-100 px-2 py-0.5 text-[11px] text-slate-600">
                      {claw.securityLevel}
                    </span>
                  </label>
                );
              })}
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setAuthTarget(null)}>
              取消
            </Button>
            <Button
              type="button"
              onClick={handleSubmitAuthorize}
              className="bg-[#184ff2] text-white hover:bg-[#1442cc]"
            >
              保存授权（已选 {authSelectedClawIds.length} 个）
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Credential Detail Dialog */}
      <Dialog
        open={Boolean(detailTarget)}
        onOpenChange={(open) => !open && setDetailTargetId(null)}
      >
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-[600px]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <code className="rounded bg-slate-100 px-2 py-0.5 font-mono text-base text-slate-900">
                {detailTarget?.envKey}
              </code>
              <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-normal text-slate-600">
                {detailTarget?.valueType === "secret" ? "Secret 加密凭证" : "普通环境变量"}
              </span>
            </DialogTitle>
            <DialogDescription>{detailTarget?.description}</DialogDescription>
          </DialogHeader>

          {detailTarget ? (
            <div className="space-y-4 py-1 text-sm">
              <div className="grid gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4 sm:grid-cols-2">
                <div>
                  <div className="text-xs text-slate-400">密文 / 值保护</div>
                  <div className="mt-1 font-mono text-xs text-slate-800">
                    {detailTarget.valueType === "secret"
                      ? `${detailTarget.maskedPreview}（AES-256-GCM · 不可查看明文）`
                      : detailTarget.plainValue}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-400">关联 Skill 与出网 Host</div>
                  <div className="mt-1 text-xs text-slate-800">
                    {detailTarget.skillName} →{" "}
                    <code className="font-mono text-blue-700">{detailTarget.egressHost}</code>
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-400">注入模式</div>
                  <div className="mt-1 text-xs text-slate-800">
                    {INJECTION_MODE_META[detailTarget.injectionMode].label}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-400">最近注入时间</div>
                  <div className="mt-1 text-xs text-slate-800">
                    {detailTarget.lastInjectedAt ?? "暂未在沙盒执行中注入"}
                  </div>
                </div>
              </div>

              <div>
                <div className="mb-2 text-xs font-medium text-slate-500">
                  已授权 Claw（{detailTarget.boundClawIds.length}）
                </div>
                {detailTarget.boundClawIds.length === 0 ? (
                  <div className="rounded-lg border border-dashed border-slate-200 px-3 py-3 text-xs text-slate-400">
                    暂未授权给任何 Claw
                  </div>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {detailTarget.boundClawIds.map((clawId) => (
                      <Link
                        key={clawId}
                        href={`/claw-hub-next/claws/${clawId}?section=credentials`}
                        className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:border-blue-300 hover:text-blue-700"
                      >
                        {getClawName(clawId)}
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </Link>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <div className="mb-2 text-xs font-medium text-slate-500">最近关联审计记录</div>
                <div className="max-h-48 divide-y divide-slate-100 overflow-y-auto rounded-lg border border-slate-200">
                  {auditLogs
                    .filter((log) => log.envKey === detailTarget.envKey)
                    .slice(0, 6)
                    .map((log) => (
                      <div key={log.id} className="px-3.5 py-2.5 text-xs">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-medium text-slate-800">
                            {ACTION_BADGE_MAP[log.action].label} · {log.clawName}
                          </span>
                          <span className="text-[11px] text-slate-400">{log.timestamp}</span>
                        </div>
                        <p className="mt-1 text-slate-600">{log.detail}</p>
                      </div>
                    ))}
                  {auditLogs.filter((log) => log.envKey === detailTarget.envKey).length === 0 ? (
                    <div className="px-3.5 py-4 text-center text-xs text-slate-400">
                      暂无该凭证的审计记录
                    </div>
                  ) : null}
                </div>
              </div>
            </div>
          ) : null}

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setDetailTargetId(null)}>
              关闭
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirm Dialog */}
      <Dialog open={Boolean(deleteTarget)} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <DialogContent className="sm:max-w-[420px]">
          <DialogHeader>
            <DialogTitle>确认删除凭证</DialogTitle>
            <DialogDescription>
              删除 <code className="font-mono font-semibold">{deleteTarget?.envKey}</code>{" "}
              后，已绑定的{" "}
              <span className="font-medium text-slate-800">
                {deleteTarget?.boundClawIds.length ?? 0} 个 Claw
              </span>{" "}
              在下次执行关联 Skill 时将无法读取该环境变量。
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setDeleteTarget(null)}>
              取消
            </Button>
            <Button type="button" variant="destructive" onClick={handleConfirmDelete}>
              确认删除
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
