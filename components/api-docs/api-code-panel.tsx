"use client";

import { useEffect, useMemo, useState } from "react";
import { Check, Copy } from "lucide-react";
import { toast } from "sonner";
import type { ApiCodeExample, ApiEndpointDoc } from "@/lib/api-docs/types";
import { cn } from "@/lib/utils";

export type CodeLanguage = keyof ApiCodeExample;

function getAvailableLanguageTabs(
  codeObj: ApiCodeExample,
  protocol: ApiEndpointDoc["protocol"]
): Array<{ id: CodeLanguage; label: string }> {
  const tabs: Array<{ id: CodeLanguage; label: string }> = [
    { id: "curl", label: "cURL" },
  ];
  if (codeObj.python) {
    tabs.push({
      id: "python",
      label: protocol === "openai-compat" ? "OpenAI Python SDK" : "Python",
    });
  }
  if (codeObj.typescript) {
    tabs.push({
      id: "typescript",
      label: protocol === "openai-compat" ? "OpenAI Node SDK" : "TypeScript",
    });
  }
  if (codeObj.go) {
    tabs.push({ id: "go", label: "Go" });
  }
  return tabs;
}

function renderHighlightedCode(code: string, isSse = false) {
  const lines = code.split("\n");
  return lines.map((line, index) => {
    if (isSse) {
      if (line.startsWith("id:")) {
        return (
          <div key={index} className="leading-6">
            <span className="text-[#64748b]">id:</span>
            <span className="text-[#0550ae]">{line.slice(3)}</span>
          </div>
        );
      }
      if (line.startsWith("event:")) {
        return (
          <div key={index} className="leading-6">
            <span className="text-[#64748b]">event:</span>
            <span className="font-semibold text-[#0a7a4b]">{line.slice(6)}</span>
          </div>
        );
      }
      if (line.startsWith("data:")) {
        return (
          <div key={index} className="leading-6">
            <span className="text-[#64748b]">data:</span>
            <span className="text-[#b45309]">{line.slice(5)}</span>
          </div>
        );
      }
    }

    const trimmed = line.trim();
    if (trimmed.startsWith("#") || trimmed.startsWith("//")) {
      return (
        <div key={index} className="leading-6 text-[#94a3b8]">
          {line}
        </div>
      );
    }

    const keyMatch = line.match(/^(\s*)"([^"]+)"(\s*:)(.*)$/);
    if (keyMatch) {
      const [, indent, keyName, colon, rest] = keyMatch;
      const valueColored = rest.includes('"') ? (
        <span className="text-[#0a7a4b]">{rest}</span>
      ) : /\b(true|false|null)\b/.test(rest) ? (
        <span className="text-[#b45309]">{rest}</span>
      ) : /\d/.test(rest) ? (
        <span className="text-[#6d28d9]">{rest}</span>
      ) : (
        <span className="text-[#1e293b]">{rest}</span>
      );

      return (
        <div key={index} className="leading-6">
          <span>{indent}</span>
          <span className="text-[#0550ae]">&quot;{keyName}&quot;</span>
          <span className="text-[#64748b]">{colon}</span>
          {valueColored}
        </div>
      );
    }

    return (
      <div key={index} className="leading-6 text-[#1e293b]">
        {line || "\u00A0"}
      </div>
    );
  });
}

function StatusDot({ status }: { status: number }) {
  const color =
    status >= 200 && status < 300
      ? "bg-[#0cbf92]"
      : status >= 400 && status < 500
        ? "bg-amber-400"
        : "bg-[#e52e2d]";
  return <span className={cn("inline-block size-2 rounded-full", color)} />;
}

interface ApiCodePanelProps {
  endpoint: ApiEndpointDoc;
  language: CodeLanguage;
  onLanguageChange: (lang: CodeLanguage) => void;
}

export function ApiCodePanel({
  endpoint,
  language,
  onLanguageChange,
}: ApiCodePanelProps) {
  const [activeScenarioId, setActiveScenarioId] = useState<string>(
    endpoint.scenarios?.[0]?.id ?? ""
  );
  const [activeResponseIdx, setActiveResponseIdx] = useState(0);
  const [copiedKey, setCopiedKey] = useState<"req" | "res" | null>(null);

  useEffect(() => {
    setActiveScenarioId(endpoint.scenarios?.[0]?.id ?? "");
    setActiveResponseIdx(0);
  }, [endpoint]);

  const currentScenario = useMemo(
    () => endpoint.scenarios?.find((s) => s.id === activeScenarioId) ?? null,
    [activeScenarioId, endpoint.scenarios]
  );

  const activeCodeExamples = currentScenario
    ? currentScenario.code
    : endpoint.codeExamples;

  const availableTabs = useMemo(
    () => getAvailableLanguageTabs(activeCodeExamples, endpoint.protocol),
    [activeCodeExamples, endpoint.protocol]
  );

  const effectiveLanguage: CodeLanguage = availableTabs.some(
    (tab) => tab.id === language
  )
    ? language
    : "curl";

  const requestCode = useMemo(() => {
    const raw = activeCodeExamples[effectiveLanguage] ?? activeCodeExamples.curl;
    return raw;
  }, [activeCodeExamples, effectiveLanguage]);

  /** 有场景时：一个场景 = 一组请求 + 对应响应；错误响应统一放左栏错误码，不进示例区 */
  const responseList = useMemo(() => {
    if (currentScenario) return [currentScenario.response];
    return endpoint.responseExamples.filter((r) => r.status < 400);
  }, [currentScenario, endpoint.responseExamples]);

  const activeResponse = responseList[activeResponseIdx] ?? responseList[0];
  const responseBody = activeResponse
    ? activeResponse.body
    : "";

  const handleCopy = async (kind: "req" | "res", text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(kind);
      toast.success(kind === "req" ? "已复制请求示例，替换 API Key 即可运行" : "已复制到剪贴板");
      window.setTimeout(() => setCopiedKey(null), 1400);
    } catch {
      toast.error("复制失败");
    }
  };

  const handleSelectScenario = (scenarioId: string) => {
    setActiveScenarioId(scenarioId);
    setActiveResponseIdx(0);
  };

  const methodBadgeColor =
    endpoint.method === "GET"
      ? "bg-[#e8ffea] text-[#00991f] border-[#b7ebbf]"
      : endpoint.method === "DELETE"
        ? "bg-[#fff1f0] text-[#cf1322] border-[#ffccc7]"
        : "bg-[#edf5ff] text-[#184ff2] border-[#cfe0ff]";

  return (
    <div className="space-y-3 xl:sticky xl:top-[64px]">
      {endpoint.scenarios && endpoint.scenarios.length > 1 ? (
        <div className="flex flex-wrap items-center gap-1 rounded-[8px] border border-[#e8edf5] bg-[#f8fafc] p-1">
          {endpoint.scenarios.map((scenario) => (
            <button
              key={scenario.id}
              type="button"
              onClick={() => handleSelectScenario(scenario.id)}
              title={scenario.description}
              className={cn(
                "flex-1 rounded-[6px] px-2.5 py-1.5 text-[12px] font-medium whitespace-nowrap transition-colors",
                activeScenarioId === scenario.id
                  ? "bg-white text-[#184ff2] shadow-xs ring-1 ring-[#dfe5f0]"
                  : "text-[#475569] hover:text-[#181920]"
              )}
            >
              {scenario.label}
            </button>
          ))}
        </div>
      ) : null}
      {/* Request Code Card */}
      <div className="overflow-hidden rounded-[10px] border border-[#dfe5f0] bg-white text-[#1e293b] shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#e8edf5] bg-[#f5f7fc] px-3.5 py-2.5">
          <div className="flex min-w-0 items-center gap-2">
            <span
              className={cn(
                "rounded-[4px] border px-1.5 py-0.5 font-mono text-[10px] font-semibold",
                methodBadgeColor
              )}
            >
              {endpoint.method}
            </span>
            <span className="truncate font-mono text-[12px] text-[#334155]">
              {endpoint.path}
            </span>
          </div>
          <button
            type="button"
            onClick={() => void handleCopy("req", requestCode)}
            className="inline-flex items-center gap-1 rounded-[4px] border border-[#d9e0ec] bg-white px-2 py-1 text-[11px] text-[#475569] transition-colors hover:border-[#184ff2] hover:text-[#184ff2]"
          >
            {copiedKey === "req" ? (
              <Check className="size-3 text-[#0a7a4b]" />
            ) : (
              <Copy className="size-3" />
            )}
            <span>{copiedKey === "req" ? "已复制" : "复制"}</span>
          </button>
        </div>

        {/* Language Tabs：只有一种语言时不显示 */}
        {availableTabs.length > 1 ? (
        <div className="flex items-center gap-1 border-b border-[#e8edf5] bg-white px-3 pt-1.5">
          {availableTabs.map((tab) => {
            const active = effectiveLanguage === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onLanguageChange(tab.id)}
                className={cn(
                  "-mb-px border-b-2 px-2.5 py-1.5 text-[12px] font-medium transition-colors",
                  active
                    ? "border-[#184ff2] text-[#184ff2]"
                    : "border-transparent text-[#64748b] hover:text-[#181920]"
                )}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
        ) : null}

        <div className="max-h-[300px] overflow-auto bg-[#fbfcfe] px-4 py-3 font-mono text-[12px]">
          {renderHighlightedCode(requestCode)}
        </div>
      </div>

      {/* Response Card */}
      {activeResponse ? (
        <div className="overflow-hidden rounded-[10px] border border-[#dfe5f0] bg-white text-[#1e293b] shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#e8edf5] bg-[#f5f7fc] px-3.5 py-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="mr-1 text-[11px] font-medium text-[#64748b]">响应</span>
              {responseList.length === 1 ? (
                <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#181920]">
                  <StatusDot status={responseList[0].status} />
                  <span>{responseList[0].label}</span>
                </span>
              ) : responseList.map((resp, idx) => (
                <button
                  key={`${resp.label}-${idx}`}
                  type="button"
                  onClick={() => setActiveResponseIdx(idx)}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-[4px] px-2 py-1 text-[11px] font-medium transition-colors",
                    activeResponseIdx === idx
                      ? "bg-white text-[#181920] shadow-xs ring-1 ring-[#dfe5f0]"
                      : "text-[#64748b] hover:text-[#181920]"
                  )}
                >
                  <StatusDot status={resp.status} />
                  <span>{resp.label}</span>
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => void handleCopy("res", responseBody)}
              className="inline-flex items-center gap-1 rounded-[4px] border border-[#d9e0ec] bg-white px-2 py-1 text-[11px] text-[#475569] transition-colors hover:border-[#184ff2] hover:text-[#184ff2]"
            >
              {copiedKey === "res" ? (
                <Check className="size-3 text-[#0a7a4b]" />
              ) : (
                <Copy className="size-3" />
              )}
              <span>{copiedKey === "res" ? "已复制" : "复制"}</span>
            </button>
          </div>
          <div className="max-h-[340px] overflow-auto bg-[#fbfcfe] px-4 py-3 font-mono text-[12px]">
            {renderHighlightedCode(
              responseBody,
              activeResponse.contentType === "text/event-stream"
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
