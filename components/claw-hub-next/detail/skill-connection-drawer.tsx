"use client";

import { useEffect, useMemo, useState } from "react";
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
  ShieldCheck,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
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
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import type { CapabilitySkillItem } from "@/lib/mock/claw-hub-next";
import {
  findSkillTemplateByName,
  resolveSkillCredentialForClaw,
  useCredentialVault,
  type CreateServiceCredentialFieldInput,
  type ServiceCredentialItem,
} from "@/lib/mock/credential-vault";
import { cn } from "@/lib/utils";

export function SkillConnectionDrawer({
  open,
  onOpenChange,
  clawId,
  clawName,
  skill,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  clawId: string;
  clawName: string;
  skill: CapabilitySkillItem | null;
}) {
  const {
    credentials,
    addCredential,
    rotateCredentialValues,
    assignClawExclusiveCredential,
    revertClawToPublicDefault,
  } = useCredentialVault();

  const skillName = skill?.name ?? "";
  const template = useMemo(() => findSkillTemplateByName(skillName), [skillName]);
  const resolved = useMemo(
    () => resolveSkillCredentialForClaw(credentials, clawId, skillName),
    [credentials, clawId, skillName]
  );

  const publicCred = useMemo(
    () =>
      credentials.find(
        (c) =>
          c.skillName.toLowerCase() === skillName.toLowerCase() &&
          c.scope === "workspace_public" &&
          c.status === "enabled"
      ) ?? null,
    [credentials, skillName]
  );

  const exclusiveCreds = useMemo(
    () =>
      credentials.filter(
        (c) =>
          c.skillName.toLowerCase() === skillName.toLowerCase() &&
          c.scope === "claw_specific" &&
          c.status === "enabled"
      ),
    [credentials, skillName]
  );

  // Create exclusive credential form inside drawer
  const [drawerTab, setDrawerTab] = useState<"select" | "create">("select");
  const [newName, setNewName] = useState("");
  const [newFields, setNewFields] = useState<CreateServiceCredentialFieldInput[]>([]);
  const [testing, setTesting] = useState(false);
  const [testPassed, setTestPassed] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Inline quick rotate for broken credential
  const [quickRotateOpen, setQuickRotateOpen] = useState(false);
  const [quickRotateVal, setQuickRotateVal] = useState("");

  useEffect(() => {
    if (!open || !skill) return;
    const tpl = findSkillTemplateByName(skill.name);
    const hasExistingOption = Boolean(publicCred || exclusiveCreds.length > 0);
    setDrawerTab(hasExistingOption ? "select" : "create");
    setNewName(`${clawName} · ${tpl?.serviceName ?? skill.name}专属凭证`);
    setNewFields(
      tpl
        ? tpl.fields.map((f) => ({
            envKey: f.envKey,
            label: f.label,
            sensitive: f.sensitive,
            rawValue: f.defaultValue ?? "",
          }))
        : [
            {
              envKey: `${skill.name.toUpperCase().replace(/[^A-Z0-9]+/g, "_")}_API_KEY`,
              label: "外部服务访问密钥",
              sensitive: true,
              rawValue: "",
            },
          ]
    );
    setTesting(false);
    setTestPassed(false);
    setFormError(null);
    setQuickRotateOpen(false);
    setQuickRotateVal("");
  }, [open, skill, clawName, publicCred, exclusiveCreds.length]);

  const handleTestNewConnection = () => {
    const missing = newFields.find((f) => !f.rawValue.trim());
    if (missing) {
      setFormError(`请先填写「${missing.label}」`);
      return;
    }
    setFormError(null);
    setTesting(true);
    window.setTimeout(() => {
      setTesting(false);
      setTestPassed(true);
      toast.success(`已连通「${template?.allowedDomain ?? "目标服务"}」，鉴权有效`);
    }, 420);
  };

  const handleCreateExclusive = () => {
    if (!skill) return;
    const res = addCredential({
      name: newName,
      templateId: template?.id,
      serviceName: template?.serviceName ?? skill.name,
      skillName: skill.name,
      description: `在「${clawName}」技能面板就地配置的专属服务凭证。`,
      allowedDomain: template?.allowedDomain ?? "*",
      scope: "claw_specific",
      boundClawIds: [clawId],
      fields: newFields,
      testedValid: testPassed,
    });
    if (!res.ok) {
      setFormError(res.error ?? "保存失败");
      return;
    }
    toast.success(`已为「${clawName}」保存并启用专属凭证，下次对话即刻生效`);
    onOpenChange(false);
  };

  const handleQuickRotate = (cred: ServiceCredentialItem) => {
    const firstSensitive = cred.fields.find((f) => f.sensitive) ?? cred.fields[0];
    if (!firstSensitive) return;
    const res = rotateCredentialValues(
      cred.id,
      { [firstSensitive.envKey]: quickRotateVal },
      true
    );
    if (!res.ok) {
      toast.error(res.error ?? "更新失败");
      return;
    }
    toast.success(`「${cred.name}」密钥已更新并测通，技能已恢复就绪`);
    setQuickRotateOpen(false);
    setQuickRotateVal("");
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="flex w-full flex-col gap-0 p-0 sm:max-w-[480px]">
        <SheetHeader className="border-b border-slate-200 px-6 py-5 text-left">
          <div className="flex items-center gap-2">
            <KeyRound className="h-4 w-4 text-blue-600" />
            <SheetTitle className="text-base font-semibold text-slate-900">
              配置外部服务连接
            </SheetTitle>
          </div>
          <SheetDescription className="text-xs leading-5 text-slate-500">
            技能 <span className="font-semibold text-slate-800">{skill?.name}</span>
            {template ? `（${template.serviceName}）` : ""} · 凭证由空间「凭证库」加密托管，保存后不可查看明文。
          </SheetDescription>
        </SheetHeader>

        <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
          {/* Current Effective State Banner */}
          <div
            className={cn(
              "rounded-xl border p-4 text-xs",
              resolved.state === "ready" && resolved.mode === "workspace_public"
                ? "border-emerald-200 bg-emerald-50/70 text-emerald-900"
                : resolved.state === "ready" && resolved.mode === "claw_specific"
                  ? "border-blue-200 bg-blue-50/70 text-blue-900"
                  : "border-amber-200 bg-amber-50/80 text-amber-900"
            )}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="space-y-1">
                <div className="font-semibold">
                  {resolved.state === "ready" && resolved.mode === "workspace_public"
                    ? "当前状态：已就绪（使用空间公共默认凭证）"
                    : resolved.state === "ready" && resolved.mode === "claw_specific"
                      ? `当前状态：已就绪（使用专属凭证：${resolved.credential?.name}）`
                      : resolved.state === "error"
                        ? `当前状态：连接异常（${resolved.credential?.name}）`
                        : resolved.state === "disabled"
                          ? `当前状态：凭证已被停用（${resolved.credential?.name}）`
                          : "当前状态：待配置连接"}
                </div>
                <p className="leading-5 opacity-90">
                  {resolved.state === "ready" && resolved.mode === "workspace_public"
                    ? "该技能已自动复用空间公共账号，无需额外配置即可使用；如需独立账号或额度隔离，可下方切换为专属凭证。"
                    : resolved.state === "ready" && resolved.mode === "claw_specific"
                      ? "本 Claw 正在使用独立专属凭证（优先级高于空间公共默认），修改或切回均即时生效。"
                      : resolved.state === "error"
                        ? resolved.credential?.healthMessage || "外部服务鉴权失效，请更新密钥或更换其他可用凭证。"
                        : "当前空间暂无可用的公共默认凭证，请从已有凭证中选择或就地填入本 Claw 专属密钥。"}
                </p>
              </div>
            </div>

            {resolved.state === "error" && resolved.credential ? (
              <div className="mt-3 border-t border-amber-200/80 pt-3">
                {!quickRotateOpen ? (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => setQuickRotateOpen(true)}
                    className="h-7 gap-1 border-amber-300 bg-white text-xs text-amber-800 hover:bg-amber-50"
                  >
                    <RefreshCw className="h-3 w-3" />
                    就地更新密钥修复
                  </Button>
                ) : (
                  <div className="space-y-2">
                    <Input
                      type="password"
                      value={quickRotateVal}
                      onChange={(e) => setQuickRotateVal(e.target.value)}
                      placeholder="输入新密钥并测通保存"
                      className="h-8 bg-white font-mono text-xs"
                    />
                    <div className="flex gap-2">
                      <Button
                        type="button"
                        size="sm"
                        onClick={() => handleQuickRotate(resolved.credential!)}
                        className="h-7 bg-[#184ff2] text-xs text-white hover:bg-[#1442cc]"
                      >
                        测通并更新
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() => setQuickRotateOpen(false)}
                        className="h-7 text-xs"
                      >
                        取消
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            ) : null}
          </div>

          {/* Drawer Mode Switch */}
          <div className="grid grid-cols-2 gap-1.5 rounded-lg bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => setDrawerTab("select")}
              className={cn(
                "rounded-md px-3 py-1.5 text-xs font-medium transition-colors",
                drawerTab === "select"
                  ? "bg-white text-blue-700 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              )}
            >
              选用空间已有凭证
            </button>
            <button
              type="button"
              onClick={() => setDrawerTab("create")}
              className={cn(
                "rounded-md px-3 py-1.5 text-xs font-medium transition-colors",
                drawerTab === "create"
                  ? "bg-white text-blue-700 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              )}
            >
              新建本 Claw 专属凭证
            </button>
          </div>

          {drawerTab === "select" ? (
            <div className="space-y-3">
              {/* Public default option */}
              {publicCred ? (
                <div
                  className={cn(
                    "rounded-xl border p-4 transition-colors",
                    resolved.mode === "workspace_public"
                      ? "border-emerald-300 bg-emerald-50/40"
                      : "border-slate-200 bg-white"
                  )}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <Globe className="h-3.5 w-3.5 text-emerald-600" />
                        <span className="text-sm font-semibold text-slate-900">
                          {publicCred.name}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500">{publicCred.description}</p>
                      <div className="text-[11px] text-slate-400">
                        包含：{publicCred.fields.map((f) => `${f.label} (${f.maskedPreview})`).join("、")}
                      </div>
                    </div>
                    {resolved.mode === "workspace_public" ? (
                      <span className="shrink-0 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-medium text-emerald-700">
                        使用中
                      </span>
                    ) : (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          revertClawToPublicDefault(clawId, skillName);
                          toast.success(`「${skillName}」已切回使用空间公共默认凭证`);
                        }}
                        className="h-7 shrink-0 text-xs"
                      >
                        切回公共默认
                      </Button>
                    )}
                  </div>
                </div>
              ) : (
                <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 p-4 text-xs text-slate-500">
                  空间管理员尚未为「{skillName}」配置公共默认凭证。你可切换到右侧「新建本 Claw 专属凭证」就地配置，或前往后台「凭证库」设为全空间共享。
                </div>
              )}

              {/* Exclusive credentials list */}
              {exclusiveCreds.length > 0 ? (
                <div className="space-y-2">
                  <div className="text-xs font-medium text-slate-500">
                    本技能可用的专属凭证
                  </div>
                  {exclusiveCreds.map((cred) => {
                    const isUsing =
                      resolved.mode === "claw_specific" &&
                      resolved.credential?.id === cred.id;
                    return (
                      <div
                        key={cred.id}
                        className={cn(
                          "rounded-xl border p-4",
                          isUsing
                            ? "border-blue-300 bg-blue-50/40"
                            : "border-slate-200 bg-white"
                        )}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="space-y-1">
                            <div className="flex items-center gap-2">
                              <Lock className="h-3.5 w-3.5 text-blue-600" />
                              <span className="text-sm font-semibold text-slate-900">
                                {cred.name}
                              </span>
                            </div>
                            <div className="text-[11px] text-slate-500">
                              包含：{cred.fields.map((f) => `${f.label} (${f.maskedPreview})`).join("、")}
                            </div>
                          </div>
                          {isUsing ? (
                            <span className="shrink-0 rounded-full bg-blue-100 px-2.5 py-0.5 text-xs font-medium text-blue-700">
                              专属生效中
                            </span>
                          ) : (
                            <Button
                              type="button"
                              size="sm"
                              onClick={() => {
                                assignClawExclusiveCredential(cred.id, clawId);
                                toast.success(`已切换为专属凭证「${cred.name}」`);
                              }}
                              className="h-7 shrink-0 bg-[#184ff2] text-xs text-white hover:bg-[#1442cc]"
                            >
                              选用此凭证
                            </Button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : null}
            </div>
          ) : (
            /* Tab: Create Exclusive Credential Inline */
            <div className="space-y-4">
              {template ? (
                <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs">
                  <span className="text-slate-600">
                    允许访问域名：<code className="font-mono text-slate-900">{template.allowedDomain}</code>
                  </span>
                  <a
                    href={template.helpUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-medium text-blue-600 hover:underline"
                  >
                    {template.helpLabel}
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              ) : null}

              <div className="space-y-1.5">
                <Label htmlFor="drawer-cred-name">专属凭证名称</Label>
                <Input
                  id="drawer-cred-name"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="输入便于区分的凭证名称"
                  className="h-9 text-sm"
                />
              </div>

              <div className="space-y-3">
                {newFields.map((field, index) => (
                  <div key={field.envKey} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <Label>
                        {field.label} <span className="text-rose-500">*</span>
                      </Label>
                      <span className="text-[11px] text-slate-400">
                        {field.sensitive ? "加密保存 · 写后不可查看" : "非敏感地址"}
                      </span>
                    </div>
                    <Input
                      type={field.sensitive ? "password" : "text"}
                      value={field.rawValue}
                      onChange={(e) => {
                        setTestPassed(false);
                        setNewFields((prev) =>
                          prev.map((f, i) =>
                            i === index ? { ...f, rawValue: e.target.value } : f
                          )
                        );
                      }}
                      placeholder={
                        field.sensitive
                          ? "粘贴密钥（自动忽略首尾空白）"
                          : "输入服务地址"
                      }
                      className="h-9 font-mono text-xs"
                    />
                  </div>
                ))}
              </div>

              {testPassed ? (
                <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-700">
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  连通性检测通过，可立即保存应用
                </div>
              ) : null}

              {formError ? (
                <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
                  {formError}
                </div>
              ) : null}

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  disabled={testing}
                  onClick={handleTestNewConnection}
                  className="gap-1.5"
                >
                  {testing ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Activity className="h-3.5 w-3.5" />
                  )}
                  测试连接
                </Button>
                <Button
                  type="button"
                  onClick={handleCreateExclusive}
                  className="gap-1.5 bg-[#184ff2] text-white hover:bg-[#1442cc]"
                >
                  <Plus className="h-3.5 w-3.5" />
                  保存并应用到当前 Claw
                </Button>
              </div>
            </div>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-slate-200 bg-slate-50 px-6 py-3.5 text-xs text-slate-500">
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
            防泄露脱敏与域名限制已默认启用
          </span>
          <Link
            href="/security?tab=credentials"
            className="inline-flex items-center gap-1 font-medium text-blue-600 hover:underline"
          >
            去空间凭证库管理
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </SheetContent>
    </Sheet>
  );
}

export function ClawCredentialsOverviewDialog({
  open,
  onOpenChange,
  clawId,
  clawName,
  skills,
  onConfigureSkill,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  clawId: string;
  clawName: string;
  skills: CapabilitySkillItem[];
  onConfigureSkill: (skill: CapabilitySkillItem) => void;
}) {
  const { credentials } = useCredentialVault();

  const externalSkillRows = useMemo(() => {
    return skills
      .map((skill) => {
        const template = findSkillTemplateByName(skill.name);
        if (!template) return null;
        return {
          skill,
          template,
          resolved: resolveSkillCredentialForClaw(credentials, clawId, skill.name),
        };
      })
      .filter((row): row is NonNullable<typeof row> => Boolean(row));
  }, [skills, credentials, clawId]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-[640px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <KeyRound className="h-4 w-4 text-blue-600" />
            「{clawName}」外部服务凭证总览
          </DialogTitle>
          <DialogDescription>
            汇总当前 Claw 挂载技能所匹配的外部服务连接（专属凭证优先于空间公共默认凭证）。
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3 py-1">
          {externalSkillRows.length === 0 ? (
            <div className="rounded-lg border border-dashed border-slate-200 px-4 py-8 text-center text-xs text-slate-500">
              当前 Claw 挂载的技能均无需配置外部服务凭证。
            </div>
          ) : (
            <div className="divide-y divide-slate-100 rounded-xl border border-slate-200">
              {externalSkillRows.map(({ skill, template, resolved }) => (
                <div
                  key={skill.id}
                  className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-slate-900">{skill.name}</span>
                      <span className="text-xs text-slate-500">→ {template.serviceName}</span>
                    </div>
                    {resolved.credential ? (
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                        <span>
                          当前使用：
                          <strong className="font-medium text-slate-700">
                            {resolved.credential.name}
                          </strong>
                        </span>
                        <span className="inline-flex items-center gap-1 text-[11px] text-slate-400">
                          <EyeOff className="h-3 w-3" />
                          {resolved.credential.fields.map((f) => f.maskedPreview).join(" / ")}
                        </span>
                      </div>
                    ) : (
                      <div className="text-xs text-amber-700">暂无可用凭证，需要就地绑定或新增</div>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    {resolved.state === "ready" && resolved.mode === "workspace_public" ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700">
                        <CheckCircle2 className="h-3 w-3" />
                        空间公共默认
                      </span>
                    ) : resolved.state === "ready" && resolved.mode === "claw_specific" ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-medium text-blue-700">
                        <Lock className="h-3 w-3" />
                        本 Claw 专属
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-700">
                        <AlertTriangle className="h-3 w-3" />
                        {resolved.state === "error" ? "连接异常" : "待配置"}
                      </span>
                    )}
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        onOpenChange(false);
                        onConfigureSkill(skill);
                      }}
                      className="h-7 text-xs"
                    >
                      调整连接
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <DialogFooter className="flex-wrap gap-2 sm:justify-between">
          <Button type="button" variant="outline" asChild className="gap-1.5 text-xs">
            <Link href="/security?tab=credentials">
              前往空间凭证库
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </Button>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            关闭
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
