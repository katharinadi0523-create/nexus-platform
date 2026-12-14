"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import { AppWindow, Bot, Check, ChevronLeft, ChevronRight, CircleAlert, LoaderCircle, MousePointer2, PanelRightOpen, RotateCcw, ShieldCheck, UserRound, X } from "lucide-react";
import { ComposerWithAgents } from "@/components/my-claw/chat/composer-with-agents";
import { getPersonalClawDetail } from "@/lib/mock/my-claw/personal-claw";
import type { MyClawSessionListItem } from "@/lib/mock/my-claw/types";
import type { RawItem } from "./execution-process/model";
import { ExecutionTurn } from "./execution-process/execution-turn";
import type { BrowserActivityEvent, BrowserActivitySnapshot, BrowserOpenRequest } from "./live-browser-surface";
import { PersonalConversationSidePanel, type PersonalPanelView } from "./personal-conversation-side-panel";

type BrowserPermissionScenario = "browser_tool" | "public_page" | "signed_in_data" | "high_impact" | "human_verification";

function BrowserUseIcon({ className = "h-4 w-4" }: { className?: string }) {
  return <span className={`relative inline-flex ${className}`} aria-hidden="true"><AppWindow className="h-full w-full" /><MousePointer2 className="absolute -bottom-0.5 -right-1 h-2.5 w-2.5 fill-white stroke-current" /></span>;
}

export function BrowserDemoSessionPanel({ session }: { session: MyClawSessionListItem }) {
  const [draft, setDraft] = useState("");
  const detail = useMemo(() => getPersonalClawDetail(), []);
  const [panelOpen, setPanelOpen] = useState(false);
  const [panelView, setPanelView] = useState<PersonalPanelView>("browser");
  const [panelWidth, setPanelWidth] = useState(620);
  const [openRequest, setOpenRequest] = useState<BrowserOpenRequest>();
  const requiresAuthorization = session.kind === "browser_auth_demo";
  const [permission, setPermission] = useState<"pending" | "allowed" | "denied">(requiresAuthorization ? "pending" : "allowed");
  const [permissionScenario, setPermissionScenario] = useState<BrowserPermissionScenario>("signed_in_data");
  const [actionDecision, setActionDecision] = useState<"pending" | "confirmed" | "cancelled">("pending");
  const [humanStepComplete, setHumanStepComplete] = useState(false);
  const [activity, setActivity] = useState<BrowserActivityEvent | null>(null);
  const [activitySteps, setActivitySteps] = useState<Array<{ title: string; status: "running" | "done" | "failed"; error?: string; preview?: BrowserActivitySnapshot }>>([]);
  const [preview, setPreview] = useState<BrowserActivitySnapshot | null>(null);
  const [browserPageOpen, setBrowserPageOpen] = useState(false);
  const conversationRef = useRef<HTMLDivElement>(null);
  const browserStartedRef = useRef(false);
  const [demoCursor, setDemoCursor] = useState(0);
  const sampleUrl = "https://example.com";
  const host = new URL(sampleUrl).hostname;
  const activityStatus = activity?.status;
  const activityTitle = activityStatus === "running" ? "正在使用浏览器" : activityStatus === "failed" ? "浏览器调用失败" : "使用了浏览器";
  const browserInSidePanel = panelOpen && panelView === "browser" && browserPageOpen;
  const browserTaskStatus = activityStatus === "failed" ? "任务失败" : demoCursor === 0 ? "任务进行中" : "任务已完成";
  const browserCardState = !panelOpen || panelView !== "browser"
    ? demoCursor === 1 ? "hidden" : "preview"
    : demoCursor === 1
      ? "hidden"
      : activityStatus === "failed"
        ? "failed"
        : !browserPageOpen
          ? "opening"
          : "open";
  const browserRunSettled = activityStatus === "failed" || (activitySteps.length >= 2 && activitySteps.slice(-2).every((step) => step.status === "done"));
  const processItems = useMemo<{ items: RawItem[]; runningId: string | null }>(() => {
    const items: RawItem[] = [
      { kind: "narration", id: "browser-demo-browser-intro", text: "我先搜索 Example Domain 的用途，再用内置浏览器打开页面核对。", at: 0 },
      // 网页搜索组使用预置演示结果；浏览器组的导航和读取事件来自 LiveBrowserSurface。
      {
        kind: "event", id: "browser-demo-search-event-0", tool: "web_search", category: "web",
        name: "搜索 Example Domain 的用途", runningName: "正在搜索 Example Domain 的用途", ok: true,
        segmentLabel: "搜索网页信息", runningSegmentLabel: "正在搜索网页信息",
        detail: { type: "search", query: "Example Domain 用途", results: ["Example Domain — example.com", "Example Domains — IANA"] }, at: 1,
      },
      {
        kind: "event", id: "browser-demo-search-event-1", tool: "web_search", category: "web",
        name: "筛选官方与权威来源", runningName: "正在筛选搜索来源", ok: true,
        segmentLabel: "搜索网页信息", runningSegmentLabel: "正在搜索网页信息",
        detail: { type: "raw", input: "筛选搜索结果", output: "保留 Example Domain 官方页面与 IANA 示例域名说明。" }, at: 2,
      },
      {
        kind: "event", id: "browser-demo-search-event-2", tool: "web_search", category: "web",
        name: "提炼网页用途", runningName: "正在整理搜索结果", ok: true,
        segmentLabel: "搜索网页信息", runningSegmentLabel: "正在搜索网页信息",
        detail: { type: "raw", input: "总结来源内容", output: "example.com 是用于文档示例的保留域名，不是实际业务服务。" }, at: 3,
      },
      { kind: "narration", id: "browser-demo-browser-transition", text: "搜索结果显示它用于文档示例；我继续打开网页，核对实际页面内容。", at: 4 },
    ];
    const latestStep = (titles: string[]) => [...activitySteps].reverse().find((step) => titles.includes(step.title));
    const navigateStep = latestStep(["打开网页", "访问网页"]);
    const snapshotStep = latestStep(["读取页面状态"]);
    const failed = activityStatus === "failed" || navigateStep?.status === "failed" || snapshotStep?.status === "failed";
    const completed = demoCursor === 1 && browserRunSettled && !failed;
    items.push({
      kind: "event",
      id: "browser-demo-browser-event-0",
      tool: "builtin_tool_browser_navigate",
      category: "browser",
      name: `打开 ${host}`,
      runningName: `正在打开 ${host}`,
      ok: completed || navigateStep?.status === "done",
      segmentLabel: "已使用浏览器",
      runningSegmentLabel: "正在使用浏览器",
      browserCard: { url: preview?.url ?? sampleUrl, title: preview?.title ?? host, image: preview?.image },
      detail: { type: "raw", input: `url: ${sampleUrl}`, output: failed ? activity?.error ?? "网页打开失败" : completed || navigateStep?.status === "done" ? `页面已加载：${host}` : "正在等待网页加载" },
      at: 5,
    });
    let runningId: string | null = completed || failed || navigateStep?.status === "done" ? null : "browser-demo-browser-event-0";
    if (snapshotStep) {
      items.push({ kind: "event", id: "browser-demo-browser-event-1", tool: "builtin_tool_browser_snapshot", category: "browser", name: "读取页面状态", runningName: "正在读取页面状态", ok: completed || snapshotStep.status === "done", segmentLabel: "已使用浏览器", runningSegmentLabel: "正在使用浏览器", detail: { type: "raw", input: "读取当前页面", output: snapshotStep.status === "failed" ? snapshotStep.error ?? "读取页面失败" : completed || snapshotStep.status === "done" ? `已读取页面：${preview?.title || host}` : "正在读取页面状态" }, at: 6 });
      if (!completed && !failed && snapshotStep.status === "running") runningId = "browser-demo-browser-event-1";
    }
    if (completed && snapshotStep?.status === "done") items.push({ kind: "answer", id: "browser-demo-delivery", text: "Example Domain 用于文档示例；页面已在右侧浏览器打开并完成核对。", at: 7 });
    return { items, runningId };
  }, [activity?.error, activityStatus, activitySteps, browserRunSettled, demoCursor, host, preview, sampleUrl]);
  const processState = activityStatus === "failed" ? "interrupted" : demoCursor === 1 && browserRunSettled && activitySteps.slice(-2).every((step) => step.status === "done") ? "done" : "running";
  const openWebsite = useCallback(() => {
    setOpenRequest((current) => ({ id: (current?.id ?? 0) + 1, url: sampleUrl }));
    setPanelView("browser");
    setPanelOpen(true);
  }, [sampleUrl]);

  const openBrowserFromCard = useCallback(() => {
    if (!browserPageOpen && preview) setOpenRequest((current) => ({ id: (current?.id ?? 0) + 1, url: preview.url }));
    setPanelView("browser");
    setPanelOpen(true);
  }, [browserPageOpen, preview]);

  const goDemoStep = useCallback((next: number) => {
    const target = Math.max(0, Math.min(1, next));
    if (demoCursor === 0 && target > demoCursor && !browserRunSettled) return;
    setDemoCursor(target);
    if (target === 0) {
      setActivity(null);
      setActivitySteps([]);
      browserStartedRef.current = true;
      setPanelView("browser");
      setPanelOpen(true);
      openWebsite();
      return;
    }
    setPanelOpen(false);
  }, [browserRunSettled, demoCursor, openWebsite]);

  useEffect(() => {
    if (requiresAuthorization || browserStartedRef.current) return;
    browserStartedRef.current = true;
    openWebsite();
  }, [openWebsite, requiresAuthorization]);

  useEffect(() => {
    const conversation = conversationRef.current;
    if (conversation) conversation.scrollTop = conversation.scrollHeight;
  }, [activity, activitySteps.length, demoCursor, panelOpen, permission, preview]);

  function changePermissionScenario(value: BrowserPermissionScenario) {
    setPermissionScenario(value);
    setPermission(value === "public_page" ? "allowed" : "pending");
    setActivity(null);
    setActivitySteps([]);
    setActionDecision("pending");
    setHumanStepComplete(false);
    if (value === "public_page") openWebsite();
  }

  function allowWebsite() {
    setActivitySteps([]);
    setPermission("allowed");
    openWebsite();
  }

  function handleBrowserActivity(event: BrowserActivityEvent) {
    if (event.preview) {
      const hasWebPage = event.preview.url !== "about:blank";
      setBrowserPageOpen(hasWebPage);
      if (hasWebPage) setPreview(event.preview);
    }
    if (event.source === "agent") {
      setActivity(event);
      setActivitySteps((current) => {
        if (event.status === "running") return [...current, { title: event.title, status: "running", preview: event.preview }];
        let pendingIndex = -1;
        for (let index = current.length - 1; index >= 0; index -= 1) {
          if (current[index].title === event.title && current[index].status === "running") { pendingIndex = index; break; }
        }
        if (pendingIndex < 0) return [...current, { title: event.title, status: event.status, error: event.error, preview: event.preview }];
        return current.map((step, index) => index === pendingIndex ? { ...step, status: event.status, error: event.error, preview: event.preview ?? step.preview } : step);
      });
    }
  }

  return (
    <div className="flex h-full min-h-0 flex-col bg-white">
      <header className="flex h-12 shrink-0 items-center gap-3 border-b border-slate-200 px-4"><h1 className="min-w-0 flex-1 truncate text-sm font-semibold text-slate-800">{session.title}</h1>{!panelOpen ? <button type="button" onClick={() => { setPanelOpen(true); setPanelView("browser"); }} aria-label="打开浏览器侧栏" title="打开浏览器侧栏" className="rounded-md p-1.5 text-slate-600 hover:bg-slate-100"><PanelRightOpen className="h-4 w-4" /></button> : null}</header>
      <div className="flex min-h-0 flex-1">
        <div className="flex min-w-0 flex-1 flex-col bg-[#fbfcff]">
          <div ref={conversationRef} className="min-h-0 flex-1 overflow-y-auto px-5 py-8 lg:px-10">
            <div className="mx-auto max-w-2xl space-y-6">
            {requiresAuthorization ? <div className="flex items-center gap-2 text-xs text-slate-500"><label htmlFor="browser-permission-scenario">许可情形</label><select id="browser-permission-scenario" value={permissionScenario} onChange={(event) => changePermissionScenario(event.target.value as BrowserPermissionScenario)} className="h-8 rounded-lg border border-slate-200 bg-white px-2 text-xs text-slate-700 outline-none focus:border-blue-400"><option value="browser_tool">首次调用浏览器工具</option><option value="public_page">打开任务范围内的公开网页</option><option value="signed_in_data">读取登录后的个人数据</option><option value="high_impact">执行高影响操作</option><option value="human_verification">登录或人机验证</option></select></div> : null}
            <div className="flex justify-end"><div className="max-w-[85%] rounded-2xl rounded-br-md bg-[#edf2ff] px-4 py-3 text-sm leading-6 text-slate-800"><div className="mb-1 flex items-center gap-1.5 text-[11px] text-blue-600"><UserRound className="h-3.5 w-3.5" />你</div>{requiresAuthorization ? permissionScenario === "browser_tool" ? "请用内置浏览器打开网页并完成这项任务。" : permissionScenario === "public_page" ? "请打开 example.com，阅读公开内容。" : permissionScenario === "high_impact" ? "请确认后提交这项表单操作。" : permissionScenario === "human_verification" ? "请继续处理这个需要登录或验证的网站。" : "请读取我在当前网站登录后的个人资料，并整理成摘要。" : "搜索 Example Domain 的用途，并用内置浏览器打开页面给我看。"}</div></div>
            <div className="flex items-start gap-2.5"><div className="mt-1 rounded-full bg-blue-100 p-1.5 text-blue-600"><Bot className="h-4 w-4" /></div><div className="min-w-0 max-w-[90%] space-y-3">{requiresAuthorization && permissionScenario === "signed_in_data" ? <div className="rounded-2xl rounded-tl-md border border-slate-100 bg-white px-4 py-3 text-sm leading-6 text-slate-700 shadow-sm">读取登录后的个人数据前，需要你授权本次访问。</div> : null}
              {requiresAuthorization && (permissionScenario === "browser_tool" || permissionScenario === "signed_in_data") && permission === "pending" ? <section className="max-w-md rounded-xl border border-amber-200 bg-amber-50/70 p-4" aria-label={permissionScenario === "browser_tool" ? "浏览器工具许可请求" : "网站访问权限请求"}>
                <div className="flex items-start gap-3"><span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white text-amber-700"><ShieldCheck className="h-4 w-4" /></span><div className="min-w-0 flex-1"><div className="mb-1 text-[10px] font-medium text-amber-800">{permissionScenario === "browser_tool" ? "首次调用浏览器工具" : "读取登录态数据"}</div><h2 className="text-sm font-semibold text-slate-800">{permissionScenario === "browser_tool" ? "允许 Agent 使用内置浏览器？" : "需要授权访问网站"}</h2><p className="mt-1 text-xs leading-5 text-slate-600">{permissionScenario === "browser_tool" ? "Agent 希望在本次对话中使用内置浏览器，打开网页并读取页面内容。" : <>访问 <span className="font-medium text-slate-800">{new URL(sampleUrl).origin}</span> 并读取当前登录态中的个人资料，仅用于本次任务。</>}</p>{permissionScenario === "signed_in_data" ? <p className="mt-1 text-[10px] leading-4 text-slate-400">此 Demo 只演示授权交互；Example Domain 不含真实个人资料。</p> : null}</div></div>
                <div className="mt-3 flex items-center justify-end gap-2">
                  <button type="button" onClick={() => setPermission("denied")} className="min-h-9 rounded-lg px-3 py-2 text-xs text-slate-600 hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400">拒绝</button>
                  <button type="button" onClick={allowWebsite} className="min-h-9 rounded-lg bg-slate-900 px-3 py-2 text-xs font-medium text-white hover:bg-slate-700">{permissionScenario === "browser_tool" ? "允许此对话" : "允许本次"}</button>
                </div>
              </section> : null}
              {requiresAuthorization && (permissionScenario === "browser_tool" || permissionScenario === "signed_in_data") && permission === "denied" ? <section className="max-w-md rounded-xl border border-slate-200 bg-white p-4"><div className="flex items-start gap-3"><span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-500"><X className="h-4 w-4" /></span><div><h2 className="text-sm font-medium text-slate-800">{permissionScenario === "browser_tool" ? "浏览器工具调用已拒绝" : "本次网站访问已拒绝"}</h2><p className="mt-1 text-xs leading-5 text-slate-500">{permissionScenario === "browser_tool" ? "Agent 不会在本次对话中调用内置浏览器；你仍可自行使用右侧浏览器。" : `Agent 不会读取 ${host} 的个人资料。你可以重新请求本次授权。`}</p></div></div><div className="mt-3 flex justify-end"><button type="button" onClick={() => setPermission("pending")} className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50">重新请求</button></div></section> : null}
              {requiresAuthorization && permissionScenario === "public_page" ? <div className="max-w-md rounded-xl border border-slate-100 bg-white px-4 py-3 text-sm text-slate-600">任务范围内的公开网页直接访问，无需额外站点授权。</div> : null}
              {requiresAuthorization && permissionScenario === "high_impact" ? <section className="max-w-md rounded-xl border border-amber-200 bg-amber-50/70 p-4" aria-label="高影响操作确认"><div className="flex items-start gap-3"><span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white text-amber-700"><ShieldCheck className="h-4 w-4" /></span><div><div className="mb-1 text-[10px] font-medium text-amber-800">单独确认具体操作</div><h2 className="text-sm font-semibold text-slate-800">确认提交表单？</h2><p className="mt-1 text-xs leading-5 text-slate-600">提交会将表单内容发送至网站。网站访问许可不包含此项操作。</p></div></div>{actionDecision === "pending" ? <div className="mt-3 flex justify-end gap-2"><button type="button" onClick={() => setActionDecision("cancelled")} className="min-h-9 rounded-lg px-3 py-2 text-xs text-slate-600 hover:bg-white">取消</button><button type="button" onClick={() => setActionDecision("confirmed")} className="min-h-9 rounded-lg bg-slate-900 px-3 py-2 text-xs font-medium text-white hover:bg-slate-700">确认本次操作</button></div> : <p className="mt-3 text-xs text-slate-600">{actionDecision === "confirmed" ? "已确认。本 Demo 不会实际提交或传输数据。" : "本次操作已取消，未提交数据。"}</p>}</section> : null}
              {requiresAuthorization && permissionScenario === "human_verification" ? <section className="max-w-md rounded-xl border border-slate-200 bg-white p-4" aria-label="等待用户完成验证"><div className="flex items-start gap-3"><span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-600"><UserRound className="h-4 w-4" /></span><div><div className="mb-1 text-[10px] font-medium text-slate-500">等待用户处理，不是网站授权</div><h2 className="text-sm font-semibold text-slate-800">请在网页中完成登录或验证</h2><p className="mt-1 text-xs leading-5 text-slate-600">完成后告诉 Agent；Agent 会重新读取页面，再继续任务。</p></div></div>{!humanStepComplete ? <div className="mt-3 flex justify-end"><button type="button" onClick={() => { setHumanStepComplete(true); setActivitySteps([{ title: "重新读取页面状态", status: "done" }]); }} className="min-h-9 rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50">我已完成</button></div> : <p className="mt-3 text-xs text-emerald-700">已收到完成反馈，Agent 将基于最新页面状态继续。</p>}</section> : null}
              {permission === "allowed" && !requiresAuthorization ? <>
                <ExecutionTurn items={processItems.items} runningId={processItems.runningId} state={processState} elapsed={5 + demoCursor * 2} ticking={processState === "running"} expandedByDefault segmentsExpandedByDefault onOpenBrowser={openBrowserFromCard} browserCardState={browserCardState} browserTaskStatus={browserTaskStatus} />
              </> : null}
              {permission === "allowed" && requiresAuthorization && ["browser_tool", "signed_in_data", "public_page"].includes(permissionScenario) && activity ? <section className="max-w-md overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm" aria-label="浏览器任务卡片"><header className="flex items-center gap-2.5 px-3.5 py-3"><span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-700"><BrowserUseIcon /></span><div className="min-w-0 flex-1"><div className="truncate text-sm font-medium text-slate-800">{activityTitle}</div><div className="mt-0.5 truncate text-xs text-slate-500">{activity.title} · {host}</div></div>{activityStatus === "running" ? <LoaderCircle className="h-4 w-4 shrink-0 animate-spin text-blue-600" /> : activityStatus === "failed" ? <CircleAlert className="h-4 w-4 shrink-0 text-rose-600" /> : <Check className="h-4 w-4 shrink-0 text-emerald-600" />}</header>
                {browserInSidePanel ? <div className="mx-3 mb-2 flex h-20 items-center justify-center gap-2 rounded-lg bg-slate-50 text-xs text-slate-500"><AppWindow className="h-4 w-4 text-slate-400" />浏览器已在侧边面板中打开</div> : preview ? <button type="button" onClick={() => { setPanelView("browser"); setPanelOpen(true); }} className="block w-full border-y border-slate-100 bg-slate-50 p-2 text-left" aria-label="在侧栏查看当前网页"><Image src={preview.image} alt={`${preview.title} 页面预览`} width={640} height={360} unoptimized className="mx-auto max-h-44 w-full rounded-md object-contain" /><span className="mt-1 block truncate px-1 text-[11px] text-slate-500">{preview.title || preview.url}</span></button> : <div className="mx-3 mb-2 flex h-28 items-center justify-center gap-2 rounded-lg bg-slate-50 text-xs text-slate-400">{activityStatus === "running" ? <LoaderCircle className="h-3.5 w-3.5 animate-spin" /> : null}{activityStatus === "failed" ? "页面预览不可用" : "页面加载后会显示预览"}</div>}
                {activity.error ? <div role="alert" className="px-3.5 py-2 text-xs text-rose-700">{activity.error}</div> : null}
                <div className="flex items-center gap-2 px-3.5 py-2.5">{!browserInSidePanel ? <button type="button" onClick={() => { setPanelView("browser"); setPanelOpen(true); }} className="flex h-8 items-center gap-1.5 rounded-lg bg-slate-900 px-3 text-xs font-medium text-white hover:bg-slate-700"><PanelRightOpen className="h-3.5 w-3.5" />打开浏览器</button> : <span className="flex h-8 items-center gap-1.5 rounded-lg bg-slate-50 px-3 text-xs text-slate-500"><AppWindow className="h-3.5 w-3.5" />侧栏中查看</span>}{activityStatus === "failed" ? <button type="button" onClick={openWebsite} className="h-8 rounded-lg px-2 text-xs font-medium text-blue-700 hover:bg-blue-50">重试</button> : null}</div>
              </section> : null}
              {permission === "allowed" && requiresAuthorization && ["browser_tool", "signed_in_data", "public_page"].includes(permissionScenario) && activitySteps.length > 0 ? <section aria-label="浏览器操作步骤" className="max-w-md space-y-1 px-1 py-1"><div className="px-2 text-xs font-medium text-slate-500">浏览器操作步骤</div><ol className="space-y-1">{activitySteps.map((step, index) => <li key={`${step.title}-${index}`} className="flex items-start gap-2 rounded-lg px-2 py-1.5 text-xs text-slate-600">{step.status === "running" ? <LoaderCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 animate-spin text-blue-600" /> : step.status === "failed" ? <CircleAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-600" /> : <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />}<span className="min-w-0 flex-1">{step.title}{step.status === "running" ? " · 进行中" : step.status === "done" ? " · 已完成" : " · 失败"}{step.error ? <span className="mt-0.5 block text-rose-600">{step.error}</span> : null}</span></li>)}</ol></section> : null}
              {permission === "allowed" && requiresAuthorization && ["browser_tool", "signed_in_data", "public_page"].includes(permissionScenario) && activityStatus === "done" ? <div className="max-w-md rounded-xl border border-slate-100 bg-white px-4 py-3 text-sm leading-6 text-slate-700"><div className="mb-1 text-[11px] font-medium text-slate-400">任务结果</div>{permissionScenario === "public_page" ? "公开网页无需额外站点授权，网页已在右侧打开。" : permissionScenario === "browser_tool" ? "浏览器工具许可已对本次对话生效，网页已在右侧打开。" : browserPageOpen ? "本次网站访问许可已生效，网页已在右侧打开。此 Demo 未读取真实个人资料。" : "当前侧栏没有显示网页，最近页面预览已保留在会话卡片中。"}</div> : null}
            </div></div>
            </div>
          </div>
          <div className="shrink-0 px-5 pb-4 lg:px-8">
            <div className="mx-auto w-full max-w-4xl">
              {!requiresAuthorization ? <div className="mb-2 flex items-center gap-3 rounded-lg border border-[#d6e2f5] bg-[#f5f8fe] px-3 py-2 text-[12px] text-slate-600">
                <span className="shrink-0 rounded bg-white px-1.5 py-0.5 font-medium text-[#2773ff]">演示 {demoCursor + 1}/2</span>
                <span className="min-w-0 flex-1" />
                <button type="button" onClick={() => goDemoStep(0)} className="inline-flex shrink-0 items-center gap-1 rounded px-2 py-1 hover:bg-white" aria-label="重新演示"><RotateCcw className="h-3.5 w-3.5" />从头</button>
                <button type="button" disabled={demoCursor === 0} onClick={() => goDemoStep(0)} className="inline-flex shrink-0 items-center rounded px-2 py-1 hover:bg-white disabled:opacity-40" aria-label="上一步"><ChevronLeft className="h-3.5 w-3.5" />上一步</button>
                <button type="button" disabled={demoCursor === 1 || !browserRunSettled || activityStatus === "failed"} onClick={() => goDemoStep(1)} className="inline-flex shrink-0 items-center rounded bg-[#2773ff] px-2.5 py-1 font-medium text-white hover:bg-[#1f63e0] disabled:opacity-40" aria-label="下一步">{!browserRunSettled ? "等待网页加载" : "下一步"}<ChevronRight className="h-3.5 w-3.5" /></button>
              </div> : null}
              <ComposerWithAgents detail={detail} modelScopeKey={session.id} personalMode value={draft} onChange={setDraft} onSend={() => setDraft("")} />
            </div>
          </div>
        </div>
        <PersonalConversationSidePanel open={panelOpen} personalMode view={panelView} panelWidth={panelWidth} onPanelWidthChange={setPanelWidth} onViewChange={setPanelView} onClose={() => setPanelOpen(false)} browserOpenRequest={openRequest} onBrowserActivity={handleBrowserActivity} recordBrowserPageRead={!requiresAuthorization} conversationTitle={session.title} />
      </div>
    </div>
  );
}
