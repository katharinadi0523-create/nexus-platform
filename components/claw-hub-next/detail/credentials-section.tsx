"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  EyeOff,
  Globe,
  KeyRound,
  Link2,
  Lock,
  Plus,
  Search,
  ShieldCheck,
  Terminal,
  Unlink,
} from "lucide-react";
import { toast } from "sonner";
import { SectionCard } from "@/components/claw-hub-next/detail/section-card";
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
import {
  getClawSkillDependencies,
  useCredentialVault,
} from "@/lib/mock/credential-vault";
import { cn } from "@/lib/utils";

export function ClawCredentialsSection({
  clawId,
  clawName,
}: {
  clawId: string;
  clawName: string;
}) {
  const {
    credentials,
    policy,
    bindCredentialToClaw,
    unbindCredentialFromClaw,
  } = useCredentialVault();

  const [bindDialogOpen, setBindDialogOpen] = useState(false);
  const [bindSearch, setBindSearch] = useState("");
  const [selectedToBind, setSelectedToBind] = useState<string[]>([]);

  const boundCredentials = useMemo(
    () => credentials.filter((item) => item.boundClawIds.includes(clawId)),
    [credentials, clawId]
  );

  const unboundCredentials = useMemo(
    () => credentials.filter((item) => !item.boundClawIds.includes(clawId)),
    [credentials, clawId]
  );

  const filteredUnbound = useMemo(() => {
    const q = bindSearch.trim().toLowerCase();
    if (!q) return unboundCredentials;
    return unboundCredentials.filter((item) =>
      `${item.envKey} ${item.skillName} ${item.egressHost} ${item.description}`
        .toLowerCase()
        .includes(q)
    );
  }, [unboundCredentials, bindSearch]);

  const skillDependencies = useMemo(() => getClawSkillDependencies(clawId), [clawId]);

  const dependencyRows = useMemo(() => {
    return skillDependencies.map((dep) => {
      const boundMatch = boundCredentials.find((c) => c.envKey === dep.envKey);
      const vaultMatch = credentials.find((c) => c.envKey === dep.envKey);
      let state: "ready" | "disabled" | "unbound_in_vault" | "missing" = "missing";
      if (boundMatch) {
        state = boundMatch.status === "enabled" ? "ready" : "disabled";
      } else if (vaultMatch) {
        state = "unbound_in_vault";
      }
      return {
        ...dep,
        boundMatch,
        vaultMatch,
        state,
      };
    });
  }, [skillDependencies, boundCredentials, credentials]);

  const handleOpenBindDialog = () => {
    setBindSearch("");
    setSelectedToBind([]);
    setBindDialogOpen(true);
  };

  const handleConfirmBind = () => {
    if (selectedToBind.length === 0) {
      toast.info("请至少选择一项需要绑定的凭证");
      return;
    }
    for (const credentialId of selectedToBind) {
      bindCredentialToClaw(credentialId, clawId);
    }
    toast.success(`已为「${clawName}」绑定 ${selectedToBind.length} 项凭证，下次命令执行自动生效`);
    setBindDialogOpen(false);
  };

  return (
    <SectionCard
      title="凭证"
      description="管理当前 Claw 运行 Skill 时动态注入的外部 API 密钥与环境变量，由「凭证库」集中加密托管（仅支持授权绑定，写后不可明文查看）。"
      action={
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            asChild
            className="gap-1.5 border-slate-200 bg-white text-slate-700"
          >
            <Link href="/credential-vault">
              前往凭证库
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </Button>
          <Button
            type="button"
            size="sm"
            onClick={handleOpenBindDialog}
            className="gap-1.5 bg-[#184ff2] text-white hover:bg-[#1442cc]"
          >
            <Plus className="h-3.5 w-3.5" />
            绑定凭证
          </Button>
        </div>
      }
    >
      {/* Runtime Security Notice */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-blue-200/80 bg-blue-50/60 px-4 py-3 text-xs text-blue-900">
        <div className="flex items-center gap-2">
          <Terminal className="h-4 w-4 shrink-0 text-blue-600" />
          <span>
            已绑定且启用的凭证将在 <code className="font-mono font-semibold">ExecuteSandboxCommand</code>{" "}
            时动态注入子进程 <code className="font-mono font-semibold">cmd.Env</code>，<strong>无需重启活跃沙盒</strong>。
          </span>
        </div>
        <div className="flex items-center gap-2 text-blue-700">
          <ShieldCheck className="h-3.5 w-3.5" />
          <span>
            输出脱敏：{policy.secretScrubbingEnabled ? "已启用" : "已关闭"} · 出网白名单：
            {policy.egressAllowlistEnabled ? "已启用" : "已关闭"}
          </span>
        </div>
      </div>

      {/* Skill Env Dependency Check */}
      <div className="rounded-xl border border-slate-200 bg-white">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
          <div>
            <div className="text-sm font-semibold text-slate-900">Skill 环境变量依赖巡检</div>
            <div className="mt-0.5 text-xs text-slate-500">
              自动核对当前 Claw 已挂载 Skill 在 <code className="font-mono">SKILL.md</code> 中声明的环境变量就绪情况。
            </div>
          </div>
          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs text-slate-600">
            {dependencyRows.filter((d) => d.state === "ready").length} / {dependencyRows.length} 已就绪
          </span>
        </div>
        <div className="divide-y divide-slate-100">
          {dependencyRows.map((dep) => (
            <div
              key={`${dep.skillName}-${dep.envKey}`}
              className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5"
            >
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <code className="rounded bg-slate-100 px-2 py-0.5 font-mono text-xs font-semibold text-slate-900">
                    {dep.envKey}
                  </code>
                  <span className="text-xs text-slate-500">
                    Skill：<span className="font-medium text-slate-700">{dep.skillName}</span>（{dep.skillDisplayName}）
                  </span>
                  {dep.required ? (
                    <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] text-slate-600">
                      必需
                    </span>
                  ) : null}
                </div>
                <p className="text-xs text-slate-500">{dep.description}</p>
              </div>

              <div className="flex shrink-0 items-center gap-2.5">
                {dep.state === "ready" ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    已就绪
                  </span>
                ) : dep.state === "disabled" ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-700">
                    <AlertTriangle className="h-3.5 w-3.5" />
                    已在凭证库停用
                  </span>
                ) : dep.state === "unbound_in_vault" && dep.vaultMatch ? (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      bindCredentialToClaw(dep.vaultMatch!.id, clawId);
                      toast.success(`已一键绑定「${dep.envKey}」至当前 Claw`);
                    }}
                    className="h-7 gap-1 border-blue-200 bg-blue-50 text-xs text-blue-700 hover:bg-blue-100"
                  >
                    <Link2 className="h-3.5 w-3.5" />
                    一键绑定已有凭证
                  </Button>
                ) : (
                  <div className="flex items-center gap-2">
                    <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2.5 py-1 text-xs font-medium text-rose-700">
                      <AlertTriangle className="h-3.5 w-3.5" />
                      未配置
                    </span>
                    <Button type="button" size="sm" variant="outline" asChild className="h-7 text-xs">
                      <Link href="/credential-vault">去凭证库新增</Link>
                    </Button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Bound Credentials List */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
            <KeyRound className="h-4 w-4 text-blue-600" />
            已绑定凭证（{boundCredentials.length}）
          </div>
          <span className="text-xs text-slate-400">修改或轮换密钥请前往左侧「资源管理 → 凭证库」</span>
        </div>

        {boundCredentials.length === 0 ? (
          <div className="px-5 py-10 text-center">
            <p className="text-sm text-slate-500">当前 Claw 暂未绑定任何外部凭证。</p>
            <p className="mt-1 text-xs text-slate-400">
              点击右上角「绑定凭证」从凭证库中授权已有环境变量，或前往凭证库新建。
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] border-collapse text-left">
              <thead className="bg-slate-50 text-xs font-medium text-slate-500">
                <tr>
                  <th className="px-5 py-2.5">环境变量名</th>
                  <th className="px-4 py-2.5">值保护</th>
                  <th className="px-4 py-2.5">关联 Skill / 出网 Host</th>
                  <th className="px-4 py-2.5">状态</th>
                  <th className="px-5 py-2.5 text-right">操作</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {boundCredentials.map((item) => (
                  <tr key={item.id} className="align-middle hover:bg-slate-50/70">
                    <td className="px-5 py-3.5">
                      <code className="rounded bg-slate-100 px-2 py-0.5 font-mono text-xs font-semibold text-slate-900">
                        {item.envKey}
                      </code>
                      <div className="mt-1 line-clamp-1 max-w-xs text-xs text-slate-500">
                        {item.description}
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      {item.valueType === "secret" ? (
                        <div className="space-y-0.5">
                          <span className="inline-flex items-center gap-1 rounded border border-slate-200 bg-slate-50 px-2 py-0.5 font-mono text-xs text-slate-700">
                            <Lock className="h-3 w-3 text-slate-400" />
                            {item.maskedPreview}
                          </span>
                          <div className="flex items-center gap-1 text-[11px] text-slate-400">
                            <EyeOff className="h-3 w-3" />
                            不可回显明文
                          </div>
                        </div>
                      ) : (
                        <code className="rounded border border-slate-200 bg-white px-2 py-0.5 font-mono text-xs text-slate-700">
                          {item.plainValue || item.maskedPreview}
                        </code>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-xs">
                      <div className="font-medium text-slate-700">{item.skillName}</div>
                      <div className="mt-0.5 flex items-center gap-1 font-mono text-slate-500">
                        <Globe className="h-3 w-3 text-slate-400" />
                        {item.egressHost}
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      <span
                        className={cn(
                          "inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium",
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
                    <td className="px-5 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => {
                          unbindCredentialFromClaw(item.id, clawId);
                          toast.success(`已解除「${item.envKey}」的绑定`);
                        }}
                        className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-rose-600"
                      >
                        <Unlink className="h-3.5 w-3.5" />
                        解除绑定
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Bind Existing Credential Dialog */}
      <Dialog open={bindDialogOpen} onOpenChange={setBindDialogOpen}>
        <DialogContent className="sm:max-w-[540px]">
          <DialogHeader>
            <DialogTitle>从凭证库绑定凭证</DialogTitle>
            <DialogDescription>
              选择需要授权注入给「{clawName}」的外部凭证；绑定关系将实时同步回全局「凭证库」。
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 py-1">
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <Input
                value={bindSearch}
                onChange={(e) => setBindSearch(e.target.value)}
                placeholder="搜索环境变量名、Skill 或 Host"
                className="h-9 pl-9 text-sm"
              />
            </div>

            {filteredUnbound.length === 0 ? (
              <div className="rounded-lg border border-dashed border-slate-200 px-4 py-8 text-center text-xs text-slate-500">
                {unboundCredentials.length === 0
                  ? "凭证库中的现有凭证已全部绑定给当前 Claw，可前往凭证库新增。"
                  : "未找到匹配的未绑定凭证。"}
              </div>
            ) : (
              <div className="max-h-64 divide-y divide-slate-100 overflow-y-auto rounded-lg border border-slate-200">
                {filteredUnbound.map((item) => {
                  const checked = selectedToBind.includes(item.id);
                  return (
                    <label
                      key={item.id}
                      className="flex cursor-pointer items-start gap-3 px-3.5 py-3 hover:bg-slate-50"
                    >
                      <Checkbox
                        checked={checked}
                        className="mt-0.5"
                        onCheckedChange={(next) => {
                          setSelectedToBind((prev) =>
                            next ? [...prev, item.id] : prev.filter((id) => id !== item.id)
                          );
                        }}
                      />
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs font-semibold text-slate-900">
                            {item.envKey}
                          </code>
                          <span className="text-xs text-slate-500">{item.skillName}</span>
                          {item.status === "disabled" ? (
                            <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] text-slate-500">
                              已停用
                            </span>
                          ) : null}
                        </div>
                        <div className="text-xs text-slate-500">{item.description}</div>
                      </div>
                    </label>
                  );
                })}
              </div>
            )}
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setBindDialogOpen(false)}>
              取消
            </Button>
            <Button
              type="button"
              onClick={handleConfirmBind}
              className="bg-[#184ff2] text-white hover:bg-[#1442cc]"
            >
              确认绑定（{selectedToBind.length}）
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </SectionCard>
  );
}
