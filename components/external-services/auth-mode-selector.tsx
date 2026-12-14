"use client";

import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { CircleHelp } from "lucide-react";
import { cn } from "@/lib/utils";
import type { ExternalServiceAuthMode } from "@/lib/external-services-demo";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

export function ExternalServiceFieldHelp({ content }: { content: string }) {
  return (
    <TooltipProvider delayDuration={0}>
      <Tooltip>
        <TooltipTrigger asChild>
          <button type="button" aria-label="查看说明" className="inline-flex text-slate-400 hover:text-slate-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500">
            <CircleHelp className="size-3.5" />
          </button>
        </TooltipTrigger>
        <TooltipContent side="top" className="max-w-[280px] leading-5">{content}</TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}

export function ExternalServiceAuthModeSelector({
  modes,
  value,
  onValueChange,
  disabled = false,
}: {
  modes: ExternalServiceAuthMode[];
  value: string;
  onValueChange: (value: string) => void;
  disabled?: boolean;
}) {
  return (
    <fieldset className="space-y-2" disabled={disabled}>
      <legend className="text-sm font-medium text-slate-800">授权方式</legend>
      <RadioGroup
        value={value}
        onValueChange={onValueChange}
        className="grid gap-2 sm:grid-cols-2"
      >
        {modes.map((mode) => (
          <div
            key={mode.id}
            className={cn(
              "flex cursor-pointer items-start gap-3 rounded-md border px-3 py-3 transition-colors",
              value === mode.id
                ? "border-blue-500 bg-blue-50/50"
                : "border-slate-200 bg-white hover:border-slate-300"
            )}
          >
            <RadioGroupItem
              id={`auth-mode-${mode.id}`}
              value={mode.id}
              className="mt-0.5 border-slate-300 text-blue-600"
            />
            <label htmlFor={`auth-mode-${mode.id}`} className="min-w-0 flex-1 cursor-pointer">
              <span className="block text-sm font-medium text-slate-800">{mode.label}</span>
              <span className="mt-1 block text-xs leading-5 text-slate-500">
                {mode.type === "oauth"
                  ? "通过服务商账号授权，按授权范围访问"
                  : mode.credentialHelp ?? "填写服务商提供的访问凭证"}
              </span>
            </label>
            {mode.modeHelp || mode.credentialHelp ? <ExternalServiceFieldHelp content={mode.modeHelp ?? mode.credentialHelp!} /> : null}
          </div>
        ))}
      </RadioGroup>
    </fieldset>
  );
}
