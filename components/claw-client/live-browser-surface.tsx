"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { ArrowLeft, ArrowRight, Camera, ChevronDown, ExternalLink, Globe2, LoaderCircle, MoreHorizontal, Plus, RotateCw, Search, Trash2, X, ZoomIn } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";

export type BrowserOpenRequest = { id: number; url: string };
type Frame = {
  url: string; title: string; image: string; width: number; height: number; sessionId: string;
  tabs: Array<{ id: string; url: string; title: string }>; activeTabId: string;
  canGoBack: boolean; canGoForward: boolean; zoom: number; found?: boolean;
};

export type BrowserActivityStatus = "running" | "done" | "failed";
export type BrowserActivitySnapshot = Pick<Frame, "url" | "title" | "image">;
export type BrowserActivityEvent = {
  source: "agent" | "user";
  status: BrowserActivityStatus;
  title: string;
  error?: string;
  preview?: BrowserActivitySnapshot;
};

function normalizeAddress(value: string) {
  const trimmed = value.trim();
  if (!trimmed) throw new Error("请输入网址");
  return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
}

export function LiveBrowserSurface({ openRequest, onActivity, readAfterOpen = false }: { openRequest?: BrowserOpenRequest; onActivity?: (event: BrowserActivityEvent) => void; readAfterOpen?: boolean }) {
  const [frame, setFrame] = useState<Frame | null>(null);
  const [address, setAddress] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [findOpen, setFindOpen] = useState(false);
  const [findQuery, setFindQuery] = useState("");
  const [findMiss, setFindMiss] = useState(false);
  const [clearOpen, setClearOpen] = useState(false);
  const [notice, setNotice] = useState("");
  const sessionRef = useRef<string | null>(null);
  const queueRef = useRef(Promise.resolve());
  const lastRequest = useRef(0);
  const screenshotRef = useRef<HTMLDivElement | null>(null);
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const frameRef = useRef<Frame | null>(null);
  const onActivityRef = useRef(onActivity);
  frameRef.current = frame;
  onActivityRef.current = onActivity;

  const call = useCallback(async (action: string, extra: Record<string, unknown> = {}) => {
    const response = await fetch("/api/browser-demo", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action, sessionId: sessionRef.current, ...extra }) });
    const result = await response.json() as Frame & { error?: string };
    if (!response.ok) throw new Error(result.error || "浏览器操作失败");
    if (result.sessionId) sessionRef.current = result.sessionId;
    if (result.image) {
      frameRef.current = result;
      setFrame(result);
      setAddress(result.url === "about:blank" ? "" : result.url);
    }
    return result;
  }, []);

  const enqueue = useCallback((action: string, extra: Record<string, unknown> = {}, source: "agent" | "user" = "user") => {
    queueRef.current = queueRef.current.catch(() => undefined).then(async () => {
      const actionTitle: Record<string, string> = { start: "打开网页", navigate: "访问网页", "new-tab": "新建浏览器标签", "activate-tab": "切换浏览器标签", "close-tab": "关闭浏览器标签", back: "返回上一页", forward: "前进到下一页", reload: "刷新页面", click: "操作页面", scroll: "滚动页面", type: "在页面输入", press: "操作页面控件", find: "查找页面内容", zoom: "调整页面缩放", "clear-data": "清除浏览数据", resize: "调整页面视口", snapshot: "读取页面状态" };
      const title = actionTitle[action] ?? "浏览器操作";
      const previewFrom = (value: Frame | null): BrowserActivitySnapshot | undefined => value?.image ? { url: value.url, title: value.title, image: value.image } : undefined;
      setBusy(true);
      setError("");
      setNotice("");
      onActivityRef.current?.({ source, status: "running", title, preview: previewFrom(frameRef.current) });
      try {
        const result = await call(action, extra);
        if (action === "find") setFindMiss(result.found === false);
        if (action === "clear-data") setNotice("已清除当前浏览器会话的 Cookie 与缓存");
        onActivityRef.current?.({ source, status: "done", title, preview: previewFrom(result.image ? result : frameRef.current) });
      } catch (cause) {
        const message = cause instanceof Error ? cause.message : "浏览器操作失败";
        setError(message);
        onActivityRef.current?.({ source, status: "failed", title, error: message, preview: previewFrom(frameRef.current) });
      } finally { setBusy(false); }
    });
    return queueRef.current;
  }, [call]);

  useEffect(() => {
    if (!openRequest || openRequest.id === lastRequest.current) return;
    lastRequest.current = openRequest.id;
    const current = frameRef.current;
    const existing = current?.tabs.find((item) => item.url === openRequest.url);
    const open = existing
      ? enqueue("activate-tab", { tabId: existing.id }, "agent")
      : enqueue(sessionRef.current ? "new-tab" : "start", { url: openRequest.url }, "agent");
    // In the browser collaboration demo, show page loading and page reading as separate events.
    if (readAfterOpen) void open.then(() => enqueue("snapshot", {}, "agent"));
  }, [openRequest, enqueue, readAfterOpen]);

  useEffect(() => {
    const element = viewportRef.current;
    if (!element || !frame?.sessionId) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const observer = new ResizeObserver(([entry]) => {
      if (!entry) return;
      const width = Math.floor(entry.contentRect.width);
      const height = Math.floor(entry.contentRect.height);
      if (width < 360 || height < 320) return;
      if (Math.abs(width - frameRef.current!.width) < 32 && Math.abs(height - frameRef.current!.height) < 32) return;
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => void enqueue("resize", { width, height }), 120);
    });
    observer.observe(element);
    return () => {
      observer.disconnect();
      if (timer) clearTimeout(timer);
    };
  }, [frame?.sessionId, enqueue]);

  useEffect(() => () => {
    const sessionId = sessionRef.current;
    sessionRef.current = null;
    if (sessionId) void fetch("/api/browser-demo", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "close", sessionId }), keepalive: true });
  }, []);

  function navigate(value: string) {
    try {
      const url = normalizeAddress(value);
      void enqueue(sessionRef.current ? "navigate" : "start", { url });
    } catch (cause) { setError(cause instanceof Error ? cause.message : "网址无效"); }
  }

  function newTab() { void enqueue(sessionRef.current ? "new-tab" : "start"); }

  function clickPage(event: React.MouseEvent<HTMLDivElement>) {
    if (!frame || busy) return;
    const rect = screenshotRef.current?.getBoundingClientRect();
    if (!rect) return;
    const x = Math.round((event.clientX - rect.left) / rect.width * frame.width);
    const y = Math.round((event.clientY - rect.top) / rect.height * frame.height);
    void enqueue("click", { x, y });
    event.currentTarget.focus();
  }

  function keyPage(event: React.KeyboardEvent<HTMLDivElement>) {
    if (!sessionRef.current || event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.key.length === 1) { event.preventDefault(); void enqueue("type", { text: event.key }); }
    else if (["Enter", "Tab", "Backspace", "Delete", "Escape", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(event.key)) { event.preventDefault(); void enqueue("press", { key: event.key }); }
  }

  function saveScreenshot() {
    if (!frame || frame.url === "about:blank") return;
    const link = document.createElement("a");
    link.href = frame.image;
    link.download = `网页截图-${new Date().toISOString().slice(0, 19).replace(/[:T]/g, "-")}.jpg`;
    link.click();
  }

  const zoom = frame?.zoom ?? 100;
  return (
    <div className="flex min-h-0 flex-1 flex-col bg-white">
      <div className="flex h-10 shrink-0 items-end gap-1 overflow-x-auto border-b border-slate-200 bg-slate-50 px-2 pt-1.5 [scrollbar-width:thin]" role="tablist" aria-label="浏览器标签页">
        {(frame?.tabs ?? [{ id: "blank", title: "新标签页", url: "about:blank" }]).map((tab) => <div key={tab.id} className={`flex h-8 max-w-44 min-w-24 items-center gap-1 rounded-t-lg px-2 text-xs ${tab.id === (frame?.activeTabId ?? "blank") ? "border border-b-white border-slate-200 bg-white text-slate-800" : "text-slate-500 hover:bg-slate-100"}`}>
          <button type="button" role="tab" aria-selected={tab.id === (frame?.activeTabId ?? "blank")} onClick={() => tab.id !== "blank" && void enqueue("activate-tab", { tabId: tab.id })} className="flex min-w-0 flex-1 items-center gap-1.5" title={tab.title}><Globe2 className="h-3.5 w-3.5 shrink-0" /><span className="truncate">{tab.title}</span></button>
          {tab.id !== "blank" ? <button type="button" onClick={() => void enqueue("close-tab", { tabId: tab.id })} aria-label={`关闭${tab.title}`} className="rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"><X className="h-3 w-3" /></button> : null}
        </div>)}
        <button type="button" onClick={newTab} aria-label="新建标签页" title="新建标签页" className="mb-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-slate-500 hover:bg-slate-200"><Plus className="h-3.5 w-3.5" /></button>
      </div>

      <div className="flex h-11 shrink-0 items-center gap-1 border-b border-slate-200 px-2">
        <button type="button" onClick={() => void enqueue("back")} disabled={!frame?.canGoBack || busy} aria-label="后退" title="后退" className="rounded-md p-1.5 text-slate-600 hover:bg-slate-100 disabled:text-slate-300"><ArrowLeft className="h-4 w-4" /></button>
        <button type="button" onClick={() => void enqueue("forward")} disabled={!frame?.canGoForward || busy} aria-label="前进" title="前进" className="rounded-md p-1.5 text-slate-600 hover:bg-slate-100 disabled:text-slate-300"><ArrowRight className="h-4 w-4" /></button>
        <button type="button" onClick={() => void enqueue("reload")} disabled={!frame || frame.url === "about:blank" || busy} aria-label="刷新" title="刷新" className="rounded-md p-1.5 text-slate-600 hover:bg-slate-100 disabled:text-slate-300"><RotateCw className="h-4 w-4" /></button>
        <form className="flex min-w-0 flex-1" onSubmit={(event) => { event.preventDefault(); navigate(address); }}><input aria-label="地址栏" value={address} onChange={(event) => setAddress(event.target.value)} placeholder="搜索或输入网址" className="h-8 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs text-slate-700 outline-none focus:border-blue-400 focus:bg-white" /></form>
        {busy ? <LoaderCircle className="h-4 w-4 shrink-0 animate-spin text-blue-600" /> : null}
        <DropdownMenu>
          <DropdownMenuTrigger asChild><button type="button" aria-label="浏览器更多操作" title="更多" className="rounded-md p-1.5 text-slate-600 hover:bg-slate-100"><MoreHorizontal className="h-4 w-4" /></button></DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-52">
            <DropdownMenuItem onSelect={() => setFindOpen(true)}><Search className="mr-2 h-4 w-4" />查找页面内容</DropdownMenuItem>
            <div className="flex items-center justify-between px-2 py-1.5 text-sm"><span className="flex items-center gap-2"><ZoomIn className="h-4 w-4" />缩放</span><div className="flex items-center gap-1"><button type="button" onClick={() => void enqueue("zoom", { zoom: zoom - 25 })} disabled={!frame || zoom <= 50} aria-label="缩小" className="rounded px-1.5 hover:bg-slate-100 disabled:opacity-40">−</button><span className="min-w-9 text-center text-xs">{zoom}%</span><button type="button" onClick={() => void enqueue("zoom", { zoom: zoom + 25 })} disabled={!frame || zoom >= 200} aria-label="放大" className="rounded px-1.5 hover:bg-slate-100 disabled:opacity-40">+</button></div></div>
            <DropdownMenuItem disabled={!frame || frame.url === "about:blank"} onSelect={saveScreenshot}><Camera className="mr-2 h-4 w-4" />截取页面截图</DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem disabled={!frame} onSelect={() => setClearOpen(true)}><Trash2 className="mr-2 h-4 w-4" />清除浏览数据</DropdownMenuItem>
            {frame?.url.startsWith("http") ? <DropdownMenuItem asChild><a href={frame.url} target="_blank" rel="noopener noreferrer"><ExternalLink className="mr-2 h-4 w-4" />在外部浏览器打开</a></DropdownMenuItem> : null}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {findOpen ? <form className="flex h-10 shrink-0 items-center gap-2 border-b border-slate-200 px-3" onSubmit={(event) => { event.preventDefault(); if (findQuery.trim()) void enqueue("find", { query: findQuery.trim() }); }}><Search className="h-4 w-4 text-slate-400" /><input autoFocus value={findQuery} onChange={(event) => { setFindQuery(event.target.value); setFindMiss(false); }} placeholder="在页面中查找" aria-label="在页面中查找" className="min-w-0 flex-1 text-xs outline-none" /><span className="text-[11px] text-slate-400">{findMiss ? "未找到" : ""}</span><button type="submit" className="text-xs text-blue-600">查找下一个</button><button type="button" onClick={() => { setFindOpen(false); setFindMiss(false); }} aria-label="关闭查找" className="text-slate-400"><X className="h-3.5 w-3.5" /></button></form> : null}
      {error ? <div role="alert" className="border-b border-red-100 bg-red-50 px-3 py-2 text-xs text-red-700">{error}</div> : null}
      {notice ? <div role="status" className="border-b border-blue-100 bg-blue-50 px-3 py-2 text-xs text-blue-700">{notice}</div> : null}

      {!frame || frame.url === "about:blank" ? <div className="flex min-h-0 flex-1 flex-col items-center justify-center bg-white px-6"><div className="mb-5 flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 text-blue-600"><Globe2 className="h-6 w-6" /></div><h2 className="text-lg font-semibold text-slate-800">新标签页</h2><form className="mt-5 flex w-full max-w-sm items-center rounded-xl border border-slate-200 bg-white px-3 shadow-sm" onSubmit={(event) => { event.preventDefault(); navigate(address); }}><Search className="h-4 w-4 text-slate-400" /><input value={address} onChange={(event) => setAddress(event.target.value)} placeholder="搜索或输入网址" aria-label="新标签页网址" className="h-10 min-w-0 flex-1 px-2 text-sm outline-none" /></form><button type="button" onClick={() => navigate("https://example.com")} className="mt-6 flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-slate-600 hover:bg-slate-50"><Globe2 className="h-4 w-4 text-blue-600" />Example Domain <ChevronDown className="h-3 w-3 -rotate-90 text-slate-400" /></button></div> : <div ref={viewportRef} className="flex min-h-0 flex-1 items-center justify-center overflow-hidden bg-slate-100 p-1"><div ref={screenshotRef} tabIndex={0} onClick={clickPage} onKeyDown={keyPage} onWheel={(event) => { if (!busy) void enqueue("scroll", { deltaY: event.deltaY }); }} onPaste={(event) => { event.preventDefault(); const text = event.clipboardData.getData("text/plain"); if (text) void enqueue("type", { text: text.slice(0, 500) }); }} className="relative h-full w-full overflow-hidden bg-white shadow-sm outline-none focus-visible:ring-2 focus-visible:ring-blue-500" style={{ cursor: "pointer" }} aria-label="浏览器页面"><Image src={frame.image} alt={frame.title} width={frame.width} height={frame.height} unoptimized className="block h-full w-full object-fill" /></div></div>}

      <Dialog open={clearOpen} onOpenChange={setClearOpen}><DialogContent className="sm:max-w-md"><DialogHeader><DialogTitle>清除浏览数据</DialogTitle><DialogDescription>清除当前浏览器会话的 Cookie、缓存和站点本地存储。已打开的页面不会自动关闭。</DialogDescription></DialogHeader><DialogFooter><button type="button" onClick={() => setClearOpen(false)} className="rounded-md border border-slate-200 px-4 py-2 text-sm">取消</button><button type="button" onClick={() => { setClearOpen(false); void enqueue("clear-data"); }} className="rounded-md bg-red-600 px-4 py-2 text-sm text-white">清除</button></DialogFooter></DialogContent></Dialog>
    </div>
  );
}
