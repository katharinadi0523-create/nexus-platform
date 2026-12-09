"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  Check,
  Code2,
  Copy,
  Loader2,
  Play,
  RotateCcw,
  Square,
  Terminal,
} from "lucide-react";
import { toast } from "sonner";
import type { ApiCodeExample, ApiEndpointDoc, SseMockFrame } from "@/lib/api-docs/types";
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
  baseUrl: string;
  onBaseUrlChange?: (nextBaseUrl: string) => void;
  mode: "examples" | "try-it";
  onModeChange: (mode: "examples" | "try-it") => void;
}

export function ApiCodePanel({
  endpoint,
  language,
  onLanguageChange,
  baseUrl,
  onBaseUrlChange,
  mode,
  onModeChange,
}: ApiCodePanelProps) {
  const [activeScenarioId, setActiveScenarioId] = useState<string>(
    endpoint.scenarios?.[0]?.id ?? ""
  );
  const [activeResponseIdx, setActiveResponseIdx] = useState(0);
  const [copiedKey, setCopiedKey] = useState<"req" | "res" | null>(null);

  // Try-it state
  const [apiKey, setApiKey] = useState("ak_demo_claw_9f8e7d6c5b4a");
  const [endUserId, setEndUserId] = useState("ext_user_1001");
  const [draftBody, setDraftBody] = useState(endpoint.requestBodyExample ?? "{}");
  const [isRunning, setIsRunning] = useState(false);
  const [runLatencyMs, setRunLatencyMs] = useState<number | null>(null);
  const [runStatus, setRunStatus] = useState<number | null>(null);
  const [runOutput, setRunOutput] = useState<string>("");
  const [streamFrames, setStreamFrames] = useState<SseMockFrame[]>([]);
  const timersRef = useRef<number[]>([]);

  const clearTimers = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  };

  useEffect(() => {
    setActiveScenarioId(endpoint.scenarios?.[0]?.id ?? "");
    setActiveResponseIdx(0);
    setDraftBody(
      endpoint.scenarios?.[0]?.requestBodyJson ??
        endpoint.requestBodyExample ??
        "{}"
    );
    clearTimers();
    setIsRunning(false);
    setRunOutput("");
    setStreamFrames([]);
    setRunLatencyMs(null);
    setRunStatus(null);
  }, [endpoint]);

  useEffect(() => () => clearTimers(), []);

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
    return raw.replaceAll("http://agentfoundry.api.example", baseUrl);
  }, [activeCodeExamples, baseUrl, effectiveLanguage]);

  const responseList = useMemo(() => {
    if (currentScenario) {
      const rest = endpoint.responseExamples.filter(
        (r) => r.label !== currentScenario.response.label
      );
      return [currentScenario.response, ...rest];
    }
    return endpoint.responseExamples;
  }, [currentScenario, endpoint.responseExamples]);

  const activeResponse = responseList[activeResponseIdx] ?? responseList[0];

  const handleCopy = async (kind: "req" | "res", text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(kind);
      toast.success("已复制到剪贴板");
      window.setTimeout(() => setCopiedKey(null), 1400);
    } catch {
      toast.error("复制失败");
    }
  };

  const handleSelectScenario = (scenarioId: string) => {
    setActiveScenarioId(scenarioId);
    setActiveResponseIdx(0);
    const found = endpoint.scenarios?.find((s) => s.id === scenarioId);
    if (found?.requestBodyJson) {
      setDraftBody(found.requestBodyJson);
    }
  };

  const handleSendMockRequest = () => {
    clearTimers();
    setRunOutput("");
    setStreamFrames([]);
    setRunLatencyMs(null);
    setRunStatus(null);

    if (!apiKey.trim()) {
      setRunStatus(401);
      setRunLatencyMs(28);
      setRunOutput(
        JSON.stringify(
          {
            code: "Unauthorized",
            message: "Missing Authorization Bearer API Key",
            requestID: "req_demo_unauth_01",
          },
          null,
          2
        )
      );
      return;
    }

    let parsedStreamFlag = true;
    try {
      if (draftBody.trim()) {
        const parsed = JSON.parse(draftBody) as { stream?: boolean };
        if (parsed.stream === false) parsedStreamFlag = false;
      }
    } catch {
      setRunStatus(400);
      setRunLatencyMs(19);
      setRunOutput(
        JSON.stringify(
          {
            code: "InvalidParameter",
            message: "Request body is not valid JSON",
            requestID: "req_demo_invalid_json",
          },
          null,
          2
        )
      );
      return;
    }

    const frames = endpoint.sseMockFrames;
    if (frames && frames.length > 0 && parsedStreamFlag) {
      setIsRunning(true);
      setRunStatus(200);
      let elapsed = 0;

      frames.forEach((frame, idx) => {
        elapsed += frame.delayMs ?? 320;
        const timerId = window.setTimeout(() => {
          setStreamFrames((prev) => [...prev, frame]);
          if (idx === frames.length - 1) {
            setIsRunning(false);
            setRunLatencyMs(elapsed);
          }
        }, elapsed);
        timersRef.current.push(timerId);
      });
      return;
    }

    setIsRunning(true);
    const timerId = window.setTimeout(() => {
      const jsonResp =
        endpoint.responseExamples.find((r) => r.contentType === "application/json") ??
        endpoint.responseExamples[0];
      setIsRunning(false);
      setRunStatus(jsonResp?.status ?? 200);
      setRunLatencyMs(138);
      setRunOutput(jsonResp?.body ?? "{}");
    }, 280);
    timersRef.current.push(timerId);
  };

  const handleStopMockStream = () => {
    clearTimers();
    setIsRunning(false);
    toast.info("已中断本地流式回放");
  };

  const methodBadgeColor =
    endpoint.method === "GET"
      ? "bg-[#e8ffea] text-[#00991f] border-[#b7ebbf]"
      : endpoint.method === "DELETE"
        ? "bg-[#fff1f0] text-[#cf1322] border-[#ffccc7]"
        : "bg-[#edf5ff] text-[#184ff2] border-[#cfe0ff]";

  return (
    <div className="space-y-4 xl:sticky xl:top-[64px]">
      {/* Mode Switcher */}
      <div className="flex items-center justify-between rounded-[8px] border border-[#dfe2eb] bg-[#fafbfd] p-1">
        <button
          type="button"
          onClick={() => onModeChange("examples")}
          className={cn(
            "flex flex-1 items-center justify-center gap-1.5 rounded-[6px] py-1.5 text-[13px] font-medium transition-colors",
            mode === "examples"
              ? "bg-white text-[#0f131f] shadow-[0_1px_2px_rgba(15,19,31,0.08)]"
              : "text-[#646c85] hover:text-[#0f131f]"
          )}
        >
          <Code2 className="size-3.5" />
          <span>代码示例</span>
        </button>
        <button
          type="button"
          onClick={() => onModeChange("try-it")}
          className={cn(
            "flex flex-1 items-center justify-center gap-1.5 rounded-[6px] py-1.5 text-[13px] font-medium transition-colors",
            mode === "try-it"
              ? "bg-white text-[#184ff2] shadow-[0_1px_2px_rgba(15,19,31,0.08)]"
              : "text-[#646c85] hover:text-[#0f131f]"
          )}
        >
          <Terminal className="size-3.5" />
          <span>在线调试 (Try it)</span>
        </button>
      </div>

      {mode === "examples" ? (
        <>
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

            {/* Scenario tabs if present */}
            {endpoint.scenarios && endpoint.scenarios.length > 0 ? (
              <div className="flex flex-wrap items-center gap-1 border-b border-[#e8edf5] bg-[#f8fafc] px-3 py-2">
                <span className="mr-1 text-[11px] text-[#64748b]">场景：</span>
                {endpoint.scenarios.map((scenario) => (
                  <button
                    key={scenario.id}
                    type="button"
                    onClick={() => handleSelectScenario(scenario.id)}
                    className={cn(
                      "rounded-[4px] px-2 py-0.5 text-[11px] font-medium transition-colors",
                      activeScenarioId === scenario.id
                        ? "bg-[#184ff2] text-white"
                        : "text-[#475569] hover:bg-[#eef2fa] hover:text-[#181920]"
                    )}
                  >
                    {scenario.label}
                  </button>
                ))}
              </div>
            ) : null}

            {/* Language Tabs */}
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

            <div className="max-h-[300px] overflow-auto bg-[#fbfcfe] px-4 py-3 font-mono text-[12px]">
              {renderHighlightedCode(requestCode)}
            </div>
          </div>

          {/* Response Card */}
          {activeResponse ? (
            <div className="overflow-hidden rounded-[10px] border border-[#dfe5f0] bg-white text-[#1e293b] shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#e8edf5] bg-[#f5f7fc] px-3.5 py-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  {responseList.map((resp, idx) => (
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
                  onClick={() => void handleCopy("res", activeResponse.body)}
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
                  activeResponse.body,
                  activeResponse.contentType === "text/event-stream"
                )}
              </div>
            </div>
          ) : null}
        </>
      ) : (
        /* Try-It Playground */
        <div className="overflow-hidden rounded-[10px] border border-[#dfe2eb] bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-[#ebeef5] bg-[#fafbfd] px-4 py-2.5">
            <div className="flex items-center gap-2">
              <span className="rounded bg-[#edf5ff] px-1.5 py-0.5 font-mono text-[11px] font-semibold text-[#184ff2]">
                {endpoint.method}
              </span>
              <span className="font-mono text-[12px] font-medium text-[#0f131f]">
                {endpoint.actionName}
              </span>
            </div>
            <span className="rounded bg-[#f2f3f5] px-2 py-0.5 text-[11px] text-[#646c85]">
              沙箱模拟调试
            </span>
          </div>

          <div className="space-y-3 p-4">
            {onBaseUrlChange ? (
              <div className="space-y-1.5">
                <label className="text-[12px] font-medium text-[#292f42]">
                  服务网关地址（Base URL）
                </label>
                <input
                  type="text"
                  value={baseUrl}
                  onChange={(e) => onBaseUrlChange(e.target.value)}
                  placeholder="http://agentfoundry.api.example"
                  className="h-8 w-full rounded-[4px] border border-[#c3c7d4] bg-white px-2.5 font-mono text-[12px] text-[#0f131f] outline-none focus:border-[#184ff2]"
                />
              </div>
            ) : null}

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-[12px] font-medium text-[#292f42]">
                  Authorization (Bearer Key)
                </label>
                <button
                  type="button"
                  onClick={() => setApiKey("ak_demo_claw_9f8e7d6c5b4a")}
                  className="text-[11px] text-[#184ff2] hover:underline"
                >
                  填入演示 Key
                </button>
              </div>
              <input
                type="text"
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                placeholder="请输入项目 API Key"
                className="h-8 w-full rounded-[4px] border border-[#c3c7d4] bg-white px-2.5 font-mono text-[12px] text-[#0f131f] outline-none focus:border-[#184ff2]"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-[12px] font-medium text-[#292f42]">
                X-End-User-ID
              </label>
              <input
                type="text"
                value={endUserId}
                onChange={(e) => setEndUserId(e.target.value)}
                className="h-8 w-full rounded-[4px] border border-[#c3c7d4] bg-white px-2.5 font-mono text-[12px] text-[#0f131f] outline-none focus:border-[#184ff2]"
              />
            </div>

            {endpoint.method !== "GET" && endpoint.method !== "DELETE" ? (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-[12px] font-medium text-[#292f42]">
                    Request Body (JSON)
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      setDraftBody(
                        currentScenario?.requestBodyJson ??
                          endpoint.requestBodyExample ??
                          "{}"
                      )
                    }
                    className="inline-flex items-center gap-1 text-[11px] text-[#646c85] hover:text-[#184ff2]"
                  >
                    <RotateCcw className="size-3" />
                    重置示例
                  </button>
                </div>
                <textarea
                  value={draftBody}
                  onChange={(e) => setDraftBody(e.target.value)}
                  spellCheck={false}
                  rows={8}
                  className="w-full rounded-[6px] border border-[#d9e0ec] bg-[#fbfcfe] p-3 font-mono text-[12px] leading-5 text-[#1e293b] outline-none focus:border-[#184ff2] focus:bg-white"
                />
              </div>
            ) : null}

            <div className="flex items-center gap-2">
              {isRunning ? (
                <button
                  type="button"
                  onClick={handleStopMockStream}
                  className="inline-flex h-8 flex-1 items-center justify-center gap-1.5 rounded-[4px] bg-[#e52e2d] px-4 text-[13px] font-medium text-white transition-colors hover:bg-[#c82322]"
                >
                  <Square className="size-3.5 fill-current" />
                  <span>停止接收</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleSendMockRequest}
                  className="inline-flex h-8 flex-1 items-center justify-center gap-1.5 rounded-[4px] bg-[#184ff2] px-4 text-[13px] font-medium text-white transition-colors hover:bg-[#1340cc]"
                >
                  <Play className="size-3.5 fill-current" />
                  <span>发送请求</span>
                </button>
              )}
            </div>

            {runStatus !== null ? (
              <div className="overflow-hidden rounded-[8px] border border-[#dfe5f0] bg-white text-[#1e293b]">
                <div className="flex items-center justify-between border-b border-[#e8edf5] bg-[#f5f7fc] px-3 py-2 text-[11px]">
                  <div className="flex items-center gap-2">
                    <StatusDot status={runStatus} />
                    <span className="font-mono font-semibold text-[#181920]">
                      HTTP {runStatus}
                    </span>
                    {isRunning ? (
                      <span className="inline-flex items-center gap-1 text-[#184ff2]">
                        <Loader2 className="size-3 animate-spin" />
                        SSE 流式推送中...
                      </span>
                    ) : null}
                  </div>
                  {runLatencyMs !== null ? (
                    <span className="font-mono text-[#64748b]">{runLatencyMs} ms</span>
                  ) : null}
                </div>

                <div className="max-h-[280px] overflow-auto bg-[#fbfcfe] p-3 font-mono text-[11.5px]">
                  {streamFrames.length > 0 ? (
                    <div className="space-y-2">
                      {streamFrames.map((frame) => (
                        <div
                          key={frame.id}
                          className="rounded border border-[#e8edf5] bg-white p-2"
                        >
                          <div className="text-[#64748b]">
                            id: <span className="text-[#0550ae]">{frame.id}</span>
                          </div>
                          <div className="text-[#64748b]">
                            event:{" "}
                            <span className="font-semibold text-[#0a7a4b]">
                              {frame.event}
                            </span>
                          </div>
                          <div className="break-all text-[#b45309]">
                            data: {JSON.stringify(frame.data)}
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    renderHighlightedCode(runOutput)
                  )}
                </div>
              </div>
            ) : null}
          </div>
        </div>
      )}
    </div>
  );
}
