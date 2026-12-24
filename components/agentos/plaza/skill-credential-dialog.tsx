"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useSkillCredentialStatus } from "@/lib/mock/agentos/plaza";

export function SkillCredentialDialog({
  open,
  skillName,
  skillId,
  personal = false,
  onClose,
  onConfirm,
}: {
  open: boolean;
  skillName: string;
  skillId?: string;
  /** 使用端的个人 Claw，用本人的凭证 */
  personal?: boolean;
  onClose: () => void;
  onConfirm: () => void;
}) {
  const { template, ready } = useSkillCredentialStatus(skillName, skillId, personal);
  const owner = personal ? "你" : "空间";

  if (!template) return null;

  return (
    <Dialog open={open} onOpenChange={(next) => { if (!next) onClose(); }}>
      <DialogContent className="sm:max-w-[480px]">
        <DialogHeader>
          <DialogTitle>添加「{skillName}」</DialogTitle>
          <DialogDescription>这个技能需要凭证才能使用。</DialogDescription>
        </DialogHeader>
        <div className="space-y-3 text-[13px] leading-5 text-slate-600">
          <div>
            <p className="font-medium text-slate-900">需要的凭证</p>
            <ul className="mt-1 list-disc pl-5">
              {template.fields.map((field) => (
                <li key={field.envKey}>
                  变量名 {field.envKey}，允许访问 {template.allowedDomain}
                </li>
              ))}
            </ul>
          </div>
          <p>
            {ready ? `${owner}已有这份凭证，可以直接用。` : `${owner}还没有这份凭证，填好后才能用。`}
          </p>
        </div>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>
            取消
          </Button>
          {!ready ? (
            <Button type="button" variant="outline" asChild>
              <Link href={personal ? "/claw-client?settings=credentials" : "/security?tab=credentials"} onClick={onClose}>
                去填写
              </Link>
            </Button>
          ) : null}
          <Button type="button" className="bg-[#2773ff] text-white hover:bg-blue-700" onClick={onConfirm}>
            添加
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
