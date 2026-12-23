"use client";

import { useState } from "react";
import { Button, Modal } from "@arco-design/web-react";
import { Check, ChevronDown, ShieldAlert, ShieldCheck } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { APPROVAL_MODE_LABEL, type ApprovalMode } from "@/lib/agentos/permission-rules";
import { cn } from "@/lib/utils";

const OPTIONS: Array<{ value: ApprovalMode; description: string }> = [
  { value: "default", description: "按安全中心的设置，该问的先问你" },
  { value: "full", description: "不再逐步询问，直接执行" },
];

/** 点过“不再提示”的对话，只在这次打开的页面里记住。 */
const confirmedScopes = new Set<string>();

/** 输入框底部的审批模式，跟着每条消息走。 */
export function ApprovalModePicker({ value, onChange, scopeKey }: { value: ApprovalMode; onChange: (mode: ApprovalMode) => void; scopeKey: string }) {
  const [open, setOpen] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const Icon = value === "full" ? ShieldAlert : ShieldCheck;

  const pick = (mode: ApprovalMode) => {
    setOpen(false);
    if (mode === "full" && value !== "full" && !confirmedScopes.has(scopeKey)) setConfirming(true);
    else onChange(mode);
  };
  const confirm = (remember: boolean) => {
    if (remember) confirmedScopes.add(scopeKey);
    setConfirming(false);
    onChange("full");
  };

  return (
    <>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <button
            type="button"
            aria-label={`审批模式：${APPROVAL_MODE_LABEL[value]}`}
            className={cn(
              "inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border px-3 text-[13px] transition-colors",
              value === "full" ? "border-[#fbd3a6] bg-[#fff7ed] text-[#b45309]" : "border-[#dfe2eb] bg-white text-[#292f42] hover:bg-[#f5f7fc]",
            )}
          >
            <Icon className="h-3.5 w-3.5" />
            {APPROVAL_MODE_LABEL[value]}
            <ChevronDown className="h-3.5 w-3.5 text-[#9ca3b8]" />
          </button>
        </PopoverTrigger>
        <PopoverContent side="top" align="start" sideOffset={8} className="w-[280px] rounded-[12px] border-[#ebeef5] p-1.5">
          {OPTIONS.map((option) => (
            <button key={option.value} type="button" onClick={() => pick(option.value)} className="flex w-full items-start gap-2 rounded-[8px] px-3 py-2 text-left hover:bg-[#f5f7fc]">
              <span className="min-w-0 flex-1">
                <span className="block text-[14px] leading-[22px] text-[#292f42]">{APPROVAL_MODE_LABEL[option.value]}</span>
                <span className="block text-[12px] leading-[18px] text-[#646c85]">{option.description}</span>
              </span>
              {option.value === value ? <Check className="mt-1 h-4 w-4 shrink-0 text-[#184ff2]" /> : null}
            </button>
          ))}
        </PopoverContent>
      </Popover>
      <Modal
        title="确认切换到完整的访问权限"
        visible={confirming}
        onCancel={() => setConfirming(false)}
        style={{ width: 480 }}
        footer={
          <>
            <Button type="secondary" onClick={() => setConfirming(false)}>
              取消
            </Button>
            <Button type="secondary" onClick={() => confirm(true)}>
              确认并不再提示
            </Button>
            <Button type="primary" onClick={() => confirm(false)}>
              确认
            </Button>
          </>
        }
      >
        启用完整的访问权限后，Agent 将减少确认步骤，并且可以直接执行更多操作，包括危险操作、敏感操作或外部命令。仅建议在您信任当前任务时使用。
      </Modal>
    </>
  );
}
