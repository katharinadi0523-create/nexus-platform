"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  Activity,
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  ExternalLink,
  EyeOff,
  Globe,
  KeyRound,
  Loader2,
  Lock,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Zap,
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
  CREDENTIAL_USAGE_LABEL,
  SKILL_CREDENTIAL_TEMPLATES,
  useCredentialVault,
  type CreateServiceCredentialFieldInput,
  type CredentialAuditAction,
  type CredentialScope,
  type CredentialUsage,
  type ServiceCredentialItem,
} from "@/lib/mock/credential-vault";
import { cn } from "@/lib/utils";

const USAGE_OPTIONS = Object.entries(CREDENTIAL_USAGE_LABEL).map(([value, label]) => ({ value, label }));

function usageLabel(item: ServiceCredentialItem) {
  return CREDENTIAL_USAGE_LABEL[item.usage ?? "skill"];
}

type VaultTab = "credentials" | "security-audit";
type CreateMode = "template" | "custom";
type StatusFilterValue = "all" | "enabled" | "disabled" | "error";

const ACTION_BADGE_MAP: Record<
  CredentialAuditAction,
  { label: string; className: string }
> = {
  use: {
    label: "正常使用",
    className: "bg-blue-50 text-blue-700 border-blue-200",
  },
  scrub_hit: {
    label: "脱敏拦截",
    className: "bg-amber-50 text-amber-700 border-amber-200",
  },
  domain_block: {
    label: "域名拦截",
    className: "bg-rose-50 text-rose-700 border-rose-200",
  },
  rotate: {
    label: "密钥轮换",
    className: "bg-indigo-50 text-indigo-700 border-indigo-200",
  },
  scope_change: {
    label: "范围变更",
    className: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
  test: {
    label: "连通检测",
    className: "bg-sky-50 text-sky-700 border-sky-200",
  },
  create: {
    label: "新增凭证",
    className: "bg-slate-100 text-slate-700 border-slate-200",
  },
};

export function CredentialVaultWorkbench() {
  const {
    credentials,
    auditLogs,
    policy,
    addCredential,
    rotateCredentialValues,
    testCredentialConnection,
    updateCredentialScope,
    toggleCredentialStatus,
    deleteCredential,
    updatePolicy,
    resetDemoData,
  } = useCredentialVault();

  const [activeTab, setActiveTab] = useState<VaultTab>("credentials");

  // Filters for credentials list
  const [query, setQuery] = useState("");
  const [usageFilter, setUsageFilter] = useState<"all" | CredentialUsage>("all");
  const [scopeFilter, setScopeFilter] = useState<"all" | CredentialScope>("all");
  const [statusFilter, setStatusFilter] = useState<StatusFilterValue>("all");

  // Filters for audit logs
  const [auditQuery, setAuditQuery] = useState("");
  const [auditActionFilter, setAuditActionFilter] = useState<"all" | CredentialAuditAction>("all");

  // Row testing spinner
  const [testingId, setTestingId] = useState<string | null>(null);

  // Create Dialog state
  const [createOpen, setCreateOpen] = useState(false);
  const [createMode, setCreateMode] = useState<CreateMode>("template");
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>(
    SKILL_CREDENTIAL_TEMPLATES[0]!.id
  );
  const [createName, setCreateName] = useState("");
  const [createUsage, setCreateUsage] = useState<CredentialUsage>("skill");
  const [createSkillName, setCreateSkillName] = useState("");
  const [createServiceName, setCreateServiceName] = useState("");
  const [createAllowedDomain, setCreateAllowedDomain] = useState("");
  const [createDescription, setCreateDescription] = useState("");
  const [createScope, setCreateScope] = useState<CredentialScope>("workspace_public");
  const [createBoundClawIds, setCreateBoundClawIds] = useState<string[]>([]);
  const [createFields, setCreateFields] = useState<CreateServiceCredentialFieldInput[]>([]);
  const [createTestState, setCreateTestState] = useState<"idle" | "testing" | "passed">("idle");
  const [createError, setCreateError] = useState<string | null>(null);

  // Rotate Dialog state
  const [rotateTarget, setRotateTarget] = useState<ServiceCredentialItem | null>(null);
  const [rotateValues, setRotateValues] = useState<Record<string, string>>({});
  const [rotateTestPassed, setRotateTestPassed] = useState(false);
  const [rotateTesting, setRotateTesting] = useState(false);
  const [rotateError, setRotateError] = useState<string | null>(null);

  // Scope Dialog state
  const [scopeTarget, setScopeTarget] = useState<ServiceCredentialItem | null>(null);
  const [scopeDraft, setScopeDraft] = useState<CredentialScope>("workspace_public");
  const [scopeClawIds, setScopeClawIds] = useState<string[]>([]);
  const [scopeClawSearch, setScopeClawSearch] = useState("");
  const [scopeError, setScopeError] = useState<string | null>(null);

  // Detail Dialog state
  const [detailTargetId, setDetailTargetId] = useState<string | null>(null);

  // Disable / Delete Impact Confirm Dialog
  const [toggleTarget, setToggleTarget] = useState<ServiceCredentialItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ServiceCredentialItem | null>(null);

  const selectedTemplate = useMemo(
    () => SKILL_CREDENTIAL_TEMPLATES.find((tpl) => tpl.id === selectedTemplateId),
    [selectedTemplateId]
  );

  const detailTarget = useMemo(
    () => credentials.find((item) => item.id === detailTargetId) ?? null,
    [credentials, detailTargetId]
  );

  const stats = useMemo(() => {
    const enabledCount = credentials.filter((c) => c.status === "enabled").length;
    const publicCount = credentials.filter(
      (c) => c.status === "enabled" && c.scope === "workspace_public"
    ).length;
    const errorCount = credentials.filter(
      (c) => c.status === "enabled" && c.healthStatus === "error"
    ).length;
    const totalScrubHits = credentials.reduce((sum, c) => sum + c.scrubHitCount, 0);
    return {
      total: credentials.length,
      enabledCount,
      publicCount,
      errorCount,
      totalScrubHits,
    };
  }, [credentials]);

  const filteredCredentials = useMemo(() => {
    const q = query.trim().toLowerCase();
    return credentials.filter((item) => {
      if (usageFilter !== "all" && (item.usage ?? "skill") !== usageFilter) return false;
      if (scopeFilter !== "all" && item.scope !== scopeFilter) return false;
      if (statusFilter === "enabled" && item.status !== "enabled") return false;
      if (statusFilter === "disabled" && item.status !== "disabled") return false;
      if (
        statusFilter === "error" &&
        !(item.status === "enabled" && item.healthStatus === "error")
      ) {
        return false;
      }
      if (!q) return true;
      const clawNames = item.boundClawIds.map((id) => getClawName(id)).join(" ");
      return `${item.name} ${item.serviceName} ${item.skillName} ${item.allowedDomain} ${item.description} ${clawNames}`
        .toLowerCase()
        .includes(q);
    });
  }, [credentials, query, usageFilter, scopeFilter, statusFilter]);

  const filteredAuditLogs = useMemo(() => {
    const q = auditQuery.trim().toLowerCase();
    return auditLogs.filter((log) => {
      if (auditActionFilter !== "all" && log.action !== auditActionFilter) return false;
      if (!q) return true;
      return `${log.credentialName} ${log.clawName} ${log.skillName} ${log.detail}`
        .toLowerCase()
        .includes(q);
    });
  }, [auditLogs, auditQuery, auditActionFilter]);

  const filteredScopeClaws = useMemo(() => {
    const q = scopeClawSearch.trim().toLowerCase();
    if (!q) return clawHubList;
    return clawHubList.filter((claw) =>
      `${claw.name} ${claw.scene} ${claw.owner}`.toLowerCase().includes(q)
    );
  }, [scopeClawSearch]);

  const applyTemplateToCreateForm = (templateId: string) => {
    const tpl =
      SKILL_CREDENTIAL_TEMPLATES.find((item) => item.id === templateId) ??
      SKILL_CREDENTIAL_TEMPLATES[0]!;
    setSelectedTemplateId(tpl.id);
    setCreateName(
      tpl.defaultScopeRecommendation === "workspace_public"
        ? `${tpl.serviceName}（公共默认）`
        : `${tpl.serviceName}账号`
    );
    setCreateUsage("skill");
    setCreateSkillName(tpl.skillName);
    setCreateServiceName(tpl.serviceName);
    setCreateAllowedDomain(tpl.allowedDomain);
    setCreateDescription(tpl.description);
    setCreateScope(tpl.defaultScopeRecommendation);
    setCreateBoundClawIds([]);
    setCreateFields(
      tpl.fields.map((f) => ({
        envKey: f.envKey,
        label: f.label,
        sensitive: f.sensitive,
        rawValue: f.defaultValue ?? "",
      }))
    );
    setCreateTestState("idle");
    setCreateError(null);
  };

  const handleOpenCreate = () => {
    setCreateMode("template");
    applyTemplateToCreateForm(SKILL_CREDENTIAL_TEMPLATES[0]!.id);
    setCreateOpen(true);
  };

  const handleSwitchCreateMode = (mode: CreateMode) => {
    setCreateMode(mode);
    setCreateTestState("idle");
    setCreateError(null);
    if (mode === "template") {
      applyTemplateToCreateForm(selectedTemplateId);
    } else {
      setCreateName("");
      setCreateUsage("skill");
      setCreateSkillName("");
      setCreateServiceName("");
      setCreateAllowedDomain("");
      setCreateDescription("");
      setCreateScope("workspace_public");
      setCreateBoundClawIds([]);
      setCreateFields([
        {
          envKey: "",
          label: "接口访问密钥",
          sensitive: true,
          rawValue: "",
        },
      ]);
    }
  };

  const handleRunCreateTest = () => {
    const missing = createFields.find((f) => !f.rawValue.trim());
    if (missing) {
      setCreateError(`请先填写「${missing.label || "凭证字段"}」后再测试连接`);
      return;
    }
    setCreateError(null);
    setCreateTestState("testing");
    window.setTimeout(() => {
      setCreateTestState("passed");
      toast.success(`已连通「${createAllowedDomain || createServiceName || "目标服务"}」，鉴权有效`);
    }, 450);
  };

  const handleSubmitCreate = () => {
    const res = addCredential({
      name: createName,
      templateId: createMode === "template" ? selectedTemplateId : undefined,
      serviceName: createServiceName || createName,
      usage: createUsage,
      skillName: createSkillName,
      description: createDescription,
      allowedDomain: createAllowedDomain,
      scope: createScope,
      boundClawIds: createBoundClawIds,
      fields: createFields,
      testedValid: createTestState === "passed",
    });
    if (!res.ok) {
      setCreateError(res.error ?? "创建失败");
      return;
    }
    setCreateOpen(false);
    toast.success(
      createScope === "workspace_public"
        ? `「${createName.trim()}」已设为空间公共默认，全部 Claw 挂载技能即可免配使用`
        : `「${createName.trim()}」已加密保存并授权给指定 Claw`
    );
  };

  const handleTestRow = (item: ServiceCredentialItem) => {
    setTestingId(item.id);
    window.setTimeout(() => {
      const res = testCredentialConnection(item.id);
      setTestingId(null);
      if (res.ok) {
        toast.success(res.message);
      } else {
        toast.error(res.message);
      }
    }, 450);
  };

  const handleOpenRotate = (item: ServiceCredentialItem) => {
    setRotateTarget(item);
    const initial: Record<string, string> = {};
    for (const field of item.fields) {
      initial[field.envKey] = field.sensitive ? "" : field.plainValue ?? "";
    }
    setRotateValues(initial);
    setRotateTestPassed(false);
    setRotateTesting(false);
    setRotateError(null);
  };

  const handleRunRotateTest = () => {
    if (!rotateTarget) return;
    const hasVal = Object.values(rotateValues).some((v) => v.trim().length > 0);
    if (!hasVal) {
      setRotateError("请先输入新的凭证值后再测通");
      return;
    }
    setRotateError(null);
    setRotateTesting(true);
    window.setTimeout(() => {
      setRotateTesting(false);
      setRotateTestPassed(true);
      toast.success(`「${rotateTarget.name}」新密钥连通性检测通过`);
    }, 450);
  };

  const handleSubmitRotate = () => {
    if (!rotateTarget) return;
    const res = rotateCredentialValues(rotateTarget.id, rotateValues, rotateTestPassed);
    if (!res.ok) {
      setRotateError(res.error ?? "更新失败");
      return;
    }
    toast.success(`「${rotateTarget.name}」已更新，下次对话自动生效`);
    setRotateTarget(null);
  };

  const handleOpenScope = (item: ServiceCredentialItem) => {
    setScopeTarget(item);
    setScopeDraft(item.scope);
    setScopeClawIds(item.boundClawIds);
    setScopeClawSearch("");
    setScopeError(null);
  };

  const handleSubmitScope = () => {
    if (!scopeTarget) return;
    const res = updateCredentialScope(scopeTarget.id, scopeDraft, scopeClawIds);
    if (!res.ok) {
      setScopeError(res.error ?? "保存失败");
      return;
    }
    toast.success(
      scopeDraft === "workspace_public"
        ? `「${scopeTarget.name}」已设为空间公共默认`
        : `「${scopeTarget.name}」已授权给 ${scopeClawIds.length} 个指定 Claw`
    );
    setScopeTarget(null);
  };

  const handleConfirmToggle = () => {
    if (!toggleTarget) return;
    toggleCredentialStatus(toggleTarget.id);
    toast.success(
      toggleTarget.status === "enabled"
        ? `已停用「${toggleTarget.name}」`
        : `已重新启用「${toggleTarget.name}」`
    );
    setToggleTarget(null);
  };

  const handleConfirmDelete = () => {
    if (!deleteTarget) return;
    deleteCredential(deleteTarget.id);
    toast.success(`已删除「${deleteTarget.name}」`);
    if (detailTargetId === deleteTarget.id) {
      setDetailTargetId(null);
    }
    setDeleteTarget(null);
  };

  return (
    <div className="min-h-full bg-white">
      {/* Top Header */}
      <div className="border-b border-slate-200 bg-white px-6 py-5 lg:px-8">
        <div className="mx-auto flex max-w-6xl flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-xl font-semibold tracking-tight text-slate-900">凭证管理</h1>
            </div>
            <p className="text-sm text-slate-500">
              技能、连接器、模型连接、数据库连接和 Agent 访问外部服务时用的账号和密钥，在这里存一次，其他地方直接选。别人调用本平台用的 Key 在“API Key 管理”。
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="gap-1.5 text-slate-600"
            onClick={() => {
              resetDemoData();
              toast.success("已重置为默认示例凭证数据");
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
                凭证管理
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
                安全策略与使用记录
                <span className="rounded-full bg-slate-100 px-1.5 py-0.5 text-xs text-slate-600">
                  {auditLogs.length}
                </span>
              </button>
            </nav>
          </div>

          {activeTab === "credentials" ? (
            <>
              {/* 3-Column Product Value Strip (Zero tech jargon) */}
              <div className="grid gap-4 md:grid-cols-3">
                <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                  <div className="flex items-center gap-2 text-sm font-medium text-slate-900">
                    <Lock className="h-4 w-4 text-blue-600" />
                    加密托管 · 写后不可查看
                  </div>
                  <p className="mt-1.5 text-xs leading-5 text-slate-500">
                    敏感密钥保存后任何人无法再次查看明文，杜绝密钥写入技能说明或泄露到对话记录中。
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                  <div className="flex items-center justify-between gap-2 text-sm font-medium text-slate-900">
                    <span className="inline-flex items-center gap-2">
                      <Zap className="h-4 w-4 text-blue-600" />
                      空间共享 · 免重启生效
                    </span>
                    <span className="rounded-full bg-blue-50 px-2 py-0.5 text-[11px] font-medium text-blue-700">
                      {stats.publicCount} 项空间公共
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs leading-5 text-slate-500">
                    设为「空间公共默认」后全空间 Claw 挂载即用；轮换或更新密钥后下次对话自动生效。
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                  <div className="flex items-center justify-between gap-2 text-sm font-medium text-slate-900">
                    <span className="inline-flex items-center gap-2">
                      <ShieldCheck className="h-4 w-4 text-emerald-600" />
                      默认防护 · 脱敏与域名限制
                    </span>
                    {stats.errorCount > 0 ? (
                      <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-700">
                        {stats.errorCount} 项异常
                      </span>
                    ) : (
                      <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700">
                        {stats.enabledCount} 项正常运行
                      </span>
                    )}
                  </div>
                  <p className="mt-1.5 text-xs leading-5 text-slate-500">
                    防泄露自动脱敏：{policy.secretScrubbingEnabled ? "已开启" : "已关闭"} · 域名访问限制：
                    {policy.domainAllowlistEnabled ? "已开启" : "已关闭"} · 累计拦截 {stats.totalScrubHits} 次
                  </p>
                </div>
              </div>

              {/* Service Credentials Table */}
              <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-4">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <div className="relative">
                      <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      <Input
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        placeholder="搜索名称、服务或使用方"
                        className="h-9 w-64 pl-9 text-sm"
                      />
                    </div>
                    <Select
                      value={usageFilter}
                      onValueChange={(value) => setUsageFilter(value as "all" | CredentialUsage)}
                      className="h-9 w-36 text-sm"
                      ariaLabel="按用途筛选"
                      options={[{ value: "all", label: "全部用途" }, ...USAGE_OPTIONS]}
                    />
                    <Select
                      value={scopeFilter}
                      onValueChange={(value) => setScopeFilter(value as "all" | CredentialScope)}
                      className="h-9 w-40 text-sm"
                      ariaLabel="按生效范围筛选"
                      options={[
                        { value: "all", label: "全部范围" },
                        { value: "workspace_public", label: "空间公共默认" },
                        { value: "claw_specific", label: "指定 Claw 可用" },
                      ]}
                    />
                    <Select
                      value={statusFilter}
                      onValueChange={(value) => setStatusFilter(value as StatusFilterValue)}
                      className="h-9 w-36 text-sm"
                      ariaLabel="按状态筛选"
                      options={[
                        { value: "all", label: "全部状态" },
                        { value: "enabled", label: "已启用" },
                        { value: "error", label: "连接异常" },
                        { value: "disabled", label: "已停用" },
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

                <div className="overflow-x-auto">
                  <table className="w-full min-w-[920px] border-collapse text-left">
                    <thead className="bg-slate-50 text-xs font-medium text-slate-500">
                      <tr>
                        <th className="px-5 py-3">凭证名称 / 对应服务</th>
                        <th className="px-4 py-3">包含凭证项（脱敏）</th>
                        <th className="px-4 py-3">生效范围</th>
                        <th className="px-4 py-3">连通与启用状态</th>
                        <th className="px-5 py-3 text-right">操作</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredCredentials.map((item) => {
                        const isTesting = testingId === item.id;
                        return (
                          <tr key={item.id} className="align-top hover:bg-slate-50/70">
                            {/* Name / Service / Skill */}
                            <td className="px-5 py-4">
                              <div className="space-y-1">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="text-sm font-semibold text-slate-900">
                                    {item.name}
                                  </span>
                                  {item.scrubHitCount > 0 ? (
                                    <span
                                      className="inline-flex items-center rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-medium whitespace-nowrap text-amber-700"
                                      title="防泄露脱敏拦截次数"
                                    >
                                      脱敏 {item.scrubHitCount}
                                    </span>
                                  ) : null}
                                </div>
                                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                                  <span>{item.serviceName}</span>
                                  <span className="text-slate-300">·</span>
                                  <span>
                                    {usageLabel(item)}：<span className="font-medium text-slate-700">{item.skillName}</span>
                                  </span>
                                </div>
                                <div className="flex items-center gap-1 text-[11px] text-slate-400">
                                  <Globe className="h-3 w-3" />
                                  <span>限访域名：{item.allowedDomain}</span>
                                </div>
                              </div>
                            </td>

                            {/* Bundled Fields */}
                            <td className="px-4 py-4">
                              <div className="space-y-1.5">
                                {item.fields.map((field) => (
                                  <div
                                    key={field.envKey}
                                    className="flex flex-wrap items-center gap-1.5 text-xs"
                                  >
                                    <span className="shrink-0 text-slate-500">{field.label}：</span>
                                    {field.sensitive ? (
                                      <span className="inline-flex items-center gap-1 rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 font-mono text-[11px] whitespace-nowrap text-slate-700">
                                        <Lock className="h-2.5 w-2.5 text-slate-400" />
                                        {field.maskedPreview}
                                      </span>
                                    ) : (
                                      <span className="max-w-[180px] truncate rounded border border-slate-200 bg-white px-1.5 py-0.5 font-mono text-[11px] text-slate-700">
                                        {field.plainValue || field.maskedPreview}
                                      </span>
                                    )}
                                  </div>
                                ))}
                                {item.fields.some((f) => f.sensitive) ? (
                                  <div className="flex items-center gap-1 text-[11px] text-slate-400">
                                    <EyeOff className="h-3 w-3" />
                                    敏感项保存后不可查看明文
                                  </div>
                                ) : null}
                              </div>
                            </td>

                            {/* Effective Scope */}
                            <td className="px-4 py-4">
                              {item.scope === "workspace_public" ? (
                                <div className="space-y-1">
                                  <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-medium whitespace-nowrap text-emerald-700">
                                    <Globe className="h-3 w-3" />
                                    空间公共默认
                                  </span>
                                  <div className="text-[11px] text-slate-500">
                                    {(item.usage ?? "skill") === "skill" ? "全部 Claw 挂载即用" : "本空间可选用"}
                                  </div>
                                </div>
                              ) : (
                                <div className="space-y-1.5">
                                  <span className="inline-flex items-center rounded-full border border-blue-200 bg-blue-50 px-2 py-0.5 text-xs font-medium whitespace-nowrap text-blue-700">
                                    指定 {item.boundClawIds.length} 个 Claw
                                  </span>
                                  <div className="flex max-w-[200px] flex-wrap gap-1">
                                    {item.boundClawIds.map((clawId) => (
                                      <Link
                                        key={clawId}
                                        href={`/claw-hub-next/claws/${clawId}?section=skills`}
                                        className="inline-flex items-center gap-0.5 rounded border border-slate-200 bg-white px-1.5 py-0.5 text-[11px] whitespace-nowrap text-slate-700 hover:border-blue-300 hover:text-blue-700"
                                        title="查看该 Claw 的技能连接状态"
                                      >
                                        {getClawName(clawId)}
                                        <ArrowUpRight className="h-2.5 w-2.5 text-slate-400" />
                                      </Link>
                                    ))}
                                  </div>
                                </div>
                              )}
                            </td>

                            {/* Health & Status */}
                            <td className="px-4 py-4">
                              {item.status === "disabled" ? (
                                <div className="space-y-1">
                                  <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium whitespace-nowrap text-slate-500">
                                    <span className="h-1.5 w-1.5 rounded-full bg-slate-400" />
                                    已停用
                                  </span>
                                  <div className="text-[11px] text-slate-400">
                                    更新：{item.updatedAt}
                                  </div>
                                </div>
                              ) : item.healthStatus === "error" ? (
                                <div className="space-y-1">
                                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-medium whitespace-nowrap text-amber-700">
                                    <AlertTriangle className="h-3 w-3" />
                                    连接异常
                                  </span>
                                  <div className="max-w-[180px] text-[11px] leading-4 text-amber-700/90">
                                    {item.healthMessage || "请轮换后重新测通"}
                                  </div>
                                </div>
                              ) : (
                                <div className="space-y-1">
                                  <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium whitespace-nowrap text-emerald-700">
                                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                                    {item.healthStatus === "valid" ? "有效 · 已启用" : "待测通 · 已启用"}
                                  </span>
                                  <div className="text-[11px] text-slate-400">
                                    {item.lastTestedAt
                                      ? `测通于 ${item.lastTestedAt.slice(5, 16)}`
                                      : `更新于 ${item.updatedAt.slice(5, 16)}`}
                                  </div>
                                </div>
                              )}
                            </td>

                            {/* Actions */}
                            <td className="px-5 py-4 text-right">
                              <div className="flex items-center justify-end gap-2.5 text-xs font-medium whitespace-nowrap">
                                <button
                                  type="button"
                                  disabled={isTesting || item.status === "disabled"}
                                  onClick={() => handleTestRow(item)}
                                  className={cn(
                                    "inline-flex items-center gap-1",
                                    item.status === "disabled"
                                      ? "cursor-not-allowed text-slate-300"
                                      : "text-blue-600 hover:text-blue-700"
                                  )}
                                >
                                  {isTesting ? (
                                    <Loader2 className="h-3 w-3 animate-spin" />
                                  ) : (
                                    <Activity className="h-3 w-3" />
                                  )}
                                  测通
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleOpenRotate(item)}
                                  className="text-blue-600 hover:text-blue-700"
                                >
                                  轮换
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleOpenScope(item)}
                                  className="text-blue-600 hover:text-blue-700"
                                >
                                  范围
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
                                  onClick={() => setToggleTarget(item)}
                                  className="text-slate-600 hover:text-slate-900"
                                >
                                  {item.status === "enabled" ? "停用" : "启用"}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setDeleteTarget(item)}
                                  className="text-rose-600 hover:text-rose-700"
                                  aria-label={`删除 ${item.name}`}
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
                          <td colSpan={5} className="px-5 py-12 text-center text-sm text-slate-500">
                            没有找到匹配的服务凭证，可调整筛选条件或点击右上角「新增凭证」。
                          </td>
                        </tr>
                      ) : null}
                    </tbody>
                  </table>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 px-5 py-3 text-xs text-slate-500">
                  <span>共 {filteredCredentials.length} 份服务凭证</span>
                  <span>提示：标记为「空间公共默认」的凭证，全空间所有 Claw 挂载对应技能即可免配使用</span>
                </div>
              </section>
            </>
          ) : (
            /* Tab 2: Security Policy & Usage Logs */
            <div className="space-y-6">
              <div className="grid gap-4 lg:grid-cols-2">
                <div className="rounded-xl border border-slate-200 bg-white p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                        <ShieldAlert className="h-4 w-4 text-amber-600" />
                        防泄露自动脱敏
                      </div>
                      <p className="mt-1 text-xs leading-5 text-slate-500">
                        自动检测技能运行输出与对话回复，若意外出现已托管的敏感密钥片段（含恶意诱导输出），立即替换为安全占位符并记入拦截审计。
                      </p>
                    </div>
                    <Switch
                      checked={policy.secretScrubbingEnabled}
                      onCheckedChange={(checked) => {
                        updatePolicy({ secretScrubbingEnabled: checked });
                        toast.success(checked ? "已开启防泄露自动脱敏" : "已关闭防泄露自动脱敏（不建议）");
                      }}
                      aria-label="开启防泄露自动脱敏"
                    />
                  </div>
                  <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                    <span className="text-xs text-slate-600">同时识别常见编码变形后的密钥片段</span>
                    <Switch
                      checked={policy.scrubEncodedVariants}
                      disabled={!policy.secretScrubbingEnabled}
                      onCheckedChange={(checked) =>
                        updatePolicy({ scrubEncodedVariants: checked })
                      }
                      aria-label="同时脱敏编码变体"
                    />
                  </div>
                </div>

                <div className="rounded-xl border border-slate-200 bg-white p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                        <Globe className="h-4 w-4 text-blue-600" />
                        目标域名访问限制
                      </div>
                      <p className="mt-1 text-xs leading-5 text-slate-500">
                        严格限制技能运行环境仅可连接凭证所声明的目标服务域名（如 `api.openweathermap.org`），阻断将凭证发送到未授权外部地址的风险。
                      </p>
                    </div>
                    <Switch
                      checked={policy.domainAllowlistEnabled}
                      onCheckedChange={(checked) => {
                        updatePolicy({ domainAllowlistEnabled: checked });
                        toast.success(checked ? "已开启目标域名访问限制" : "已关闭目标域名访问限制");
                      }}
                      aria-label="开启目标域名访问限制"
                    />
                  </div>
                  <div className="mt-4 border-t border-slate-100 pt-3 text-xs text-slate-500">
                    当前策略：{policy.domainAllowlistEnabled ? "已按各凭证声明的目标域名自动放行与拦截" : "已暂停域名限制"}
                  </div>
                </div>
              </div>

              {/* Usage & Interception Logs Table */}
              <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-4">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <div className="relative">
                      <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      <Input
                        value={auditQuery}
                        onChange={(e) => setAuditQuery(e.target.value)}
                        placeholder="搜索凭证名称、技能、Claw 或事件说明"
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
                        { value: "use", label: "正常使用" },
                        { value: "scrub_hit", label: "脱敏拦截" },
                        { value: "domain_block", label: "域名拦截" },
                        { value: "test", label: "连通检测" },
                        { value: "rotate", label: "密钥轮换" },
                        { value: "scope_change", label: "范围变更" },
                        { value: "create", label: "新增凭证" },
                      ]}
                    />
                  </div>
                  <div className="text-xs text-slate-500">共 {filteredAuditLogs.length} 条记录</div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full min-w-[880px] border-collapse text-left">
                    <thead className="bg-slate-50 text-xs font-medium text-slate-500">
                      <tr>
                        <th className="px-5 py-3">时间</th>
                        <th className="px-4 py-3">事件类型</th>
                        <th className="px-4 py-3">服务凭证 / 技能</th>
                        <th className="px-4 py-3">使用方 Claw</th>
                        <th className="px-5 py-3">详细说明</th>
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
                              <div className="text-xs font-medium text-slate-900">
                                {log.credentialName}
                              </div>
                              <div className="mt-0.5 text-[11px] text-slate-500">
                                技能：{log.skillName}
                              </div>
                            </td>
                            <td className="px-4 py-3.5 text-xs whitespace-nowrap">
                              {log.clawId !== "-" ? (
                                <Link
                                  href={`/claw-hub-next/claws/${log.clawId}?section=skills`}
                                  className="inline-flex items-center gap-1 font-medium text-blue-600 hover:underline"
                                >
                                  {log.clawName}
                                  <ArrowUpRight className="h-3 w-3" />
                                </Link>
                              ) : (
                                <span className="text-slate-500">{log.clawName}</span>
                              )}
                            </td>
                            <td className="px-5 py-3.5 text-xs leading-5 text-slate-600">
                              {log.detail}
                            </td>
                          </tr>
                        );
                      })}
                      {filteredAuditLogs.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="px-5 py-12 text-center text-sm text-slate-500">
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

      {/* Create Service Credential Dialog */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-[620px]">
          <DialogHeader>
            <DialogTitle>新增服务凭证</DialogTitle>
            <DialogDescription>
              按外部服务或技能成组托管凭证。设为「空间公共默认」后，空间内所有 Claw 挂载该技能即可直接使用。
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-1">
            {/* Mode Switch */}
            <div className="grid grid-cols-2 gap-2 rounded-lg bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => handleSwitchCreateMode("template")}
                className={cn(
                  "rounded-md px-3 py-1.5 text-xs font-medium transition-colors",
                  createMode === "template"
                    ? "bg-white text-blue-700 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                )}
              >
                按技能 / 服务模板创建（推荐）
              </button>
              <button
                type="button"
                onClick={() => handleSwitchCreateMode("custom")}
                className={cn(
                  "rounded-md px-3 py-1.5 text-xs font-medium transition-colors",
                  createMode === "custom"
                    ? "bg-white text-blue-700 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                )}
              >
                自定义服务凭证组（高级）
              </button>
            </div>

            {createMode === "template" ? (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <Label>选择技能 / 外部服务模板</Label>
                  {selectedTemplate ? (
                    <a
                      href={selectedTemplate.helpUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs text-blue-600 hover:underline"
                    >
                      {selectedTemplate.helpLabel}
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  ) : null}
                </div>
                <Select
                  ariaLabel="选择技能或服务模板"
                  value={selectedTemplateId}
                  onValueChange={applyTemplateToCreateForm}
                  options={SKILL_CREDENTIAL_TEMPLATES.map((tpl) => ({
                    value: tpl.id,
                    label: `${tpl.serviceName}（关联技能：${tpl.skillName}）`,
                  }))}
                />
              </div>
            ) : null}

            {createMode === "custom" ? (
              <div className="space-y-1.5">
                <Label>用在哪</Label>
                <Select
                  ariaLabel="选择用途"
                  value={createUsage}
                  onValueChange={(value) => setCreateUsage(value as CredentialUsage)}
                  options={USAGE_OPTIONS}
                />
              </div>
            ) : null}

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="v2-cred-name">
                  凭证名称 <span className="text-rose-500">*</span>
                </Label>
                <Input
                  id="v2-cred-name"
                  value={createName}
                  onChange={(e) => setCreateName(e.target.value)}
                  placeholder="例如：OpenWeather 公共天气凭证"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="v2-cred-skill">
                  {CREDENTIAL_USAGE_LABEL[createUsage]}名称 <span className="text-rose-500">*</span>
                </Label>
                <Input
                  id="v2-cred-skill"
                  value={createSkillName}
                  disabled={createMode === "template"}
                  onChange={(e) => setCreateSkillName(e.target.value)}
                  placeholder="例如：weather-forecast"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="v2-cred-domain">允许访问的目标服务域名</Label>
              <Input
                id="v2-cred-domain"
                value={createAllowedDomain}
                onChange={(e) => setCreateAllowedDomain(e.target.value)}
                placeholder="例如：api.openweathermap.org"
                className="font-mono text-sm"
              />
            </div>

            {/* Bundled Fields */}
            <div className="space-y-2.5 rounded-xl border border-slate-200 bg-slate-50/70 p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-800">
                  凭证内容（同组打包托管）
                </span>
                {createMode === "custom" ? (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-7 text-xs"
                    onClick={() =>
                      setCreateFields((prev) => [
                        ...prev,
                        { envKey: "", label: "", sensitive: true, rawValue: "" },
                      ])
                    }
                  >
                    <Plus className="h-3 w-3" />
                    添加字段
                  </Button>
                ) : null}
              </div>

              {createFields.map((field, index) => (
                <div
                  key={`${index}-${field.envKey}`}
                  className="space-y-2 rounded-lg border border-slate-200 bg-white p-3"
                >
                  {createMode === "custom" ? (
                    <div className="grid gap-2 sm:grid-cols-3">
                      <Input
                        value={field.label}
                        onChange={(e) =>
                          setCreateFields((prev) =>
                            prev.map((f, i) => (i === index ? { ...f, label: e.target.value } : f))
                          )
                        }
                        placeholder="中文名称（如 接口密钥）"
                        className="h-8 text-xs"
                      />
                      <Input
                        value={field.envKey}
                        onChange={(e) =>
                          setCreateFields((prev) =>
                            prev.map((f, i) =>
                              i === index ? { ...f, envKey: e.target.value.toUpperCase() } : f
                            )
                          )
                        }
                        placeholder="映射键名（如 API_KEY）"
                        className="h-8 font-mono text-xs"
                      />
                      <label className="flex items-center gap-2 text-xs text-slate-600">
                        <Checkbox
                          checked={field.sensitive}
                          onCheckedChange={(checked) =>
                            setCreateFields((prev) =>
                              prev.map((f, i) =>
                                i === index ? { ...f, sensitive: Boolean(checked) } : f
                              )
                            )
                          }
                        />
                        敏感密文（写后不可见）
                      </label>
                    </div>
                  ) : (
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-slate-800">
                        {field.label} <span className="text-rose-500">*</span>
                      </span>
                      <span className="text-[11px] text-slate-400">
                        {field.sensitive ? "加密保存 · 写后不可查看" : "非敏感配置项"}
                      </span>
                    </div>
                  )}

                  <Input
                    type={field.sensitive ? "password" : "text"}
                    value={field.rawValue}
                    onChange={(e) => {
                      setCreateTestState("idle");
                      setCreateFields((prev) =>
                        prev.map((f, i) => (i === index ? { ...f, rawValue: e.target.value } : f))
                      );
                    }}
                    placeholder={
                      field.sensitive
                        ? "输入密钥内容（自动忽略首尾空白）"
                        : "输入配置值"
                    }
                    className="h-9 font-mono text-xs"
                  />
                </div>
              ))}
            </div>

            {/* Scope Selection */}
            <div className="space-y-2">
              <Label>生效范围</Label>
              <div className="grid gap-2 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => setCreateScope("workspace_public")}
                  className={cn(
                    "rounded-lg border p-3 text-left transition-colors",
                    createScope === "workspace_public"
                      ? "border-blue-500 bg-blue-50/70"
                      : "border-slate-200 bg-white hover:bg-slate-50"
                  )}
                >
                  <div className="flex items-center justify-between text-xs font-semibold text-slate-900">
                    <span>设为空间公共默认（推荐）</span>
                    {createScope === "workspace_public" ? (
                      <CheckCircle2 className="h-4 w-4 text-blue-600" />
                    ) : null}
                  </div>
                  <p className="mt-1 text-[11px] text-slate-500">
                    空间内所有 Claw 挂载该技能时自动可用，普通搭建者免配。
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => setCreateScope("claw_specific")}
                  className={cn(
                    "rounded-lg border p-3 text-left transition-colors",
                    createScope === "claw_specific"
                      ? "border-blue-500 bg-blue-50/70"
                      : "border-slate-200 bg-white hover:bg-slate-50"
                  )}
                >
                  <div className="flex items-center justify-between text-xs font-semibold text-slate-900">
                    <span>仅授权指定 Claw</span>
                    {createScope === "claw_specific" ? (
                      <CheckCircle2 className="h-4 w-4 text-blue-600" />
                    ) : null}
                  </div>
                  <p className="mt-1 text-[11px] text-slate-500">
                    用于生产/部门账号隔离，优先级高于空间公共默认。
                  </p>
                </button>
              </div>

              {createScope === "claw_specific" ? (
                <div className="grid max-h-36 grid-cols-2 gap-2 overflow-y-auto rounded-lg border border-slate-200 bg-slate-50/50 p-3">
                  {clawHubList.map((claw) => {
                    const checked = createBoundClawIds.includes(claw.id);
                    return (
                      <label
                        key={claw.id}
                        className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-xs hover:bg-white"
                      >
                        <Checkbox
                          checked={checked}
                          onCheckedChange={(next) =>
                            setCreateBoundClawIds((prev) =>
                              next ? [...prev, claw.id] : prev.filter((id) => id !== claw.id)
                            )
                          }
                        />
                        <span className="truncate font-medium text-slate-700">{claw.name}</span>
                      </label>
                    );
                  })}
                </div>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="v2-cred-desc">用途说明（可选）</Label>
              <Textarea
                id="v2-cred-desc"
                rows={2}
                value={createDescription}
                onChange={(e) => setCreateDescription(e.target.value)}
                placeholder="简要说明该账号归属与用途，方便团队协作者理解"
              />
            </div>

            {createTestState === "passed" ? (
              <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-700">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                连通性检测已通过，可放心保存上线
              </div>
            ) : null}

            {createError ? (
              <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
                {createError}
              </div>
            ) : null}
          </div>

          <DialogFooter className="flex-wrap gap-2 sm:justify-between">
            <Button
              type="button"
              variant="outline"
              disabled={createTestState === "testing"}
              onClick={handleRunCreateTest}
              className="gap-1.5"
            >
              {createTestState === "testing" ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Activity className="h-3.5 w-3.5" />
              )}
              测试连接
            </Button>
            <div className="flex items-center gap-2">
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
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Rotate Values Dialog */}
      <Dialog open={Boolean(rotateTarget)} onOpenChange={(open) => !open && setRotateTarget(null)}>
        <DialogContent className="sm:max-w-[520px]">
          <DialogHeader>
            <DialogTitle>轮换 / 更新凭证</DialogTitle>
            <DialogDescription>
              更新「{rotateTarget?.name}」的凭证值。敏感项不回显旧明文，提交后下次对话自动生效。
            </DialogDescription>
          </DialogHeader>

          {rotateTarget ? (
            <div className="space-y-3 py-1">
              {rotateTarget.fields.map((field) => (
                <div key={field.envKey} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <Label>{field.label}</Label>
                    {field.sensitive ? (
                      <span className="font-mono text-[11px] text-slate-400">
                        当前指纹：{field.maskedPreview}
                      </span>
                    ) : null}
                  </div>
                  <Input
                    type={field.sensitive ? "password" : "text"}
                    value={rotateValues[field.envKey] ?? ""}
                    onChange={(e) => {
                      setRotateTestPassed(false);
                      setRotateValues((prev) => ({
                        ...prev,
                        [field.envKey]: e.target.value,
                      }));
                    }}
                    placeholder={
                      field.sensitive
                        ? "输入新密钥（留空表示保留原密钥不变）"
                        : "输入新配置值"
                    }
                    className="font-mono text-xs"
                  />
                </div>
              ))}

              {rotateTestPassed ? (
                <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-700">
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  新凭证连通性检测通过
                </div>
              ) : null}

              {rotateError ? (
                <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
                  {rotateError}
                </div>
              ) : null}
            </div>
          ) : null}

          <DialogFooter className="flex-wrap gap-2 sm:justify-between">
            <Button
              type="button"
              variant="outline"
              disabled={rotateTesting}
              onClick={handleRunRotateTest}
              className="gap-1.5"
            >
              {rotateTesting ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Activity className="h-3.5 w-3.5" />
              )}
              测试连接
            </Button>
            <div className="flex items-center gap-2">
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
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Scope Management Dialog */}
      <Dialog open={Boolean(scopeTarget)} onOpenChange={(open) => !open && setScopeTarget(null)}>
        <DialogContent className="sm:max-w-[540px]">
          <DialogHeader>
            <DialogTitle>调整生效范围</DialogTitle>
            <DialogDescription>
              设置「{scopeTarget?.name}」对空间内 Claw 的可见与可用范围。
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 py-1">
            <div className="grid gap-2 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => {
                  setScopeDraft("workspace_public");
                  setScopeError(null);
                }}
                className={cn(
                  "rounded-lg border p-3 text-left",
                  scopeDraft === "workspace_public"
                    ? "border-blue-500 bg-blue-50/70"
                    : "border-slate-200 bg-white"
                )}
              >
                <div className="text-xs font-semibold text-slate-900">空间公共默认</div>
                <p className="mt-1 text-[11px] text-slate-500">
                  全部 Claw 挂载「{scopeTarget?.skillName}」时免配可用。
                </p>
              </button>
              <button
                type="button"
                onClick={() => {
                  setScopeDraft("claw_specific");
                  setScopeError(null);
                }}
                className={cn(
                  "rounded-lg border p-3 text-left",
                  scopeDraft === "claw_specific"
                    ? "border-blue-500 bg-blue-50/70"
                    : "border-slate-200 bg-white"
                )}
              >
                <div className="text-xs font-semibold text-slate-900">仅授权指定 Claw</div>
                <p className="mt-1 text-[11px] text-slate-500">
                  仅下面勾选的 Claw 可使用此凭证（优先级更高）。
                </p>
              </button>
            </div>

            {scopeDraft === "claw_specific" ? (
              <div className="space-y-2">
                <div className="relative">
                  <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <Input
                    value={scopeClawSearch}
                    onChange={(e) => setScopeClawSearch(e.target.value)}
                    placeholder="筛选 Claw 名称或场景"
                    className="h-9 pl-9 text-sm"
                  />
                </div>
                <div className="max-h-56 divide-y divide-slate-100 overflow-y-auto rounded-lg border border-slate-200">
                  {filteredScopeClaws.map((claw) => {
                    const checked = scopeClawIds.includes(claw.id);
                    return (
                      <label
                        key={claw.id}
                        className="flex cursor-pointer items-center justify-between gap-3 px-3.5 py-2.5 hover:bg-slate-50"
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <Checkbox
                            checked={checked}
                            onCheckedChange={(next) =>
                              setScopeClawIds((prev) =>
                                next ? [...prev, claw.id] : prev.filter((id) => id !== claw.id)
                              )
                            }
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
            ) : null}

            {scopeError ? (
              <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
                {scopeError}
              </div>
            ) : null}
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setScopeTarget(null)}>
              取消
            </Button>
            <Button
              type="button"
              onClick={handleSubmitScope}
              className="bg-[#184ff2] text-white hover:bg-[#1442cc]"
            >
              保存范围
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
            <DialogTitle className="flex flex-wrap items-center gap-2">
              <span>{detailTarget?.name}</span>
              <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-normal text-slate-600">
                {detailTarget?.serviceName}
              </span>
            </DialogTitle>
            <DialogDescription>{detailTarget?.description}</DialogDescription>
          </DialogHeader>

          {detailTarget ? (
            <div className="space-y-4 py-1 text-sm">
              <div className="grid gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4 sm:grid-cols-2">
                <div>
                  <div className="text-xs text-slate-400">{usageLabel(detailTarget)}</div>
                  <div className="mt-1 text-xs font-medium text-slate-800">
                    {detailTarget.skillName}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-400">允许访问域名</div>
                  <div className="mt-1 font-mono text-xs text-blue-700">
                    {detailTarget.allowedDomain}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-400">最近连通检测</div>
                  <div className="mt-1 text-xs text-slate-800">
                    {detailTarget.lastTestedAt
                      ? `${detailTarget.lastTestedAt}（${detailTarget.healthMessage}）`
                      : "暂未检测"}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-400">最近调用时间</div>
                  <div className="mt-1 text-xs text-slate-800">
                    {detailTarget.lastUsedAt ?? "暂未触发使用"}
                  </div>
                </div>
              </div>

              <div>
                <div className="mb-2 text-xs font-medium text-slate-500">托管字段明细</div>
                <div className="divide-y divide-slate-100 rounded-lg border border-slate-200">
                  {detailTarget.fields.map((field) => (
                    <div
                      key={field.envKey}
                      className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-xs"
                    >
                      <div>
                        <span className="font-medium text-slate-800">{field.label}</span>
                        <span className="ml-2 font-mono text-[11px] text-slate-400">
                          {field.envKey}
                        </span>
                      </div>
                      <span className="font-mono text-slate-700">
                        {field.sensitive
                          ? `${field.maskedPreview}（不可查看明文）`
                          : field.plainValue}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <div className="mb-2 text-xs font-medium text-slate-500">最近关联使用与变更记录</div>
                <div className="max-h-44 divide-y divide-slate-100 overflow-y-auto rounded-lg border border-slate-200">
                  {auditLogs
                    .filter((log) => log.credentialId === detailTarget.id)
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
                  {auditLogs.filter((log) => log.credentialId === detailTarget.id).length === 0 ? (
                    <div className="px-3.5 py-4 text-center text-xs text-slate-400">
                      暂无相关记录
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

      {/* Disable / Enable Confirm Dialog */}
      <Dialog open={Boolean(toggleTarget)} onOpenChange={(open) => !open && setToggleTarget(null)}>
        <DialogContent className="sm:max-w-[440px]">
          <DialogHeader>
            <DialogTitle>
              {toggleTarget?.status === "enabled" ? "确认停用凭证" : "确认启用凭证"}
            </DialogTitle>
            <DialogDescription>
              {toggleTarget?.status === "enabled" ? (
                toggleTarget.scope === "workspace_public" ? (
                  <>
                    停用「{toggleTarget.name}」后，<strong>空间内所有挂载「{toggleTarget.skillName}」且未配专属凭证的 Claw</strong> 将暂时无法调用该服务。
                  </>
                ) : (
                  <>
                    停用「{toggleTarget?.name}」后，受影响的{" "}
                    <strong>{toggleTarget?.boundClawIds.length ?? 0} 个 Claw</strong>{" "}
                    将无法通过此凭证调用「{toggleTarget?.skillName}」。
                  </>
                )
              ) : (
                <>重新启用「{toggleTarget?.name}」后，关联 Claw 将立即恢复可用。</>
              )}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setToggleTarget(null)}>
              取消
            </Button>
            <Button
              type="button"
              onClick={handleConfirmToggle}
              className="bg-[#184ff2] text-white hover:bg-[#1442cc]"
            >
              确认
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirm Dialog */}
      <Dialog open={Boolean(deleteTarget)} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <DialogContent className="sm:max-w-[440px]">
          <DialogHeader>
            <DialogTitle>确认删除凭证</DialogTitle>
            <DialogDescription>
              {deleteTarget?.scope === "workspace_public" ? (
                <>
                  「{deleteTarget.name}」当前为<strong>空间公共默认</strong>，删除后空间内依赖「{deleteTarget.skillName}」的 Claw 将退回「待配置连接」状态。
                </>
              ) : (
                <>
                  删除「{deleteTarget?.name}」后，已授权的{" "}
                  <strong>{deleteTarget?.boundClawIds.length ?? 0} 个 Claw</strong> 将无法继续使用该凭证。
                </>
              )}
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
