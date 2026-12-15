import { NextRequest, NextResponse } from "next/server";
import { activateBrowserDemoTab, browserDemoClearData, browserDemoFrame, browserDemoGoBack, browserDemoGoForward, browserDemoResize, browserDemoSetZoom, closeBrowserDemoSession, closeBrowserDemoTab, createBrowserDemoSession, createBrowserDemoTab, getBrowserDemoSession, validateBrowserDemoUrl } from "@/lib/browser-demo-runtime";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const failed = (error: unknown) => {
  const message = error instanceof Error ? error.message : "浏览器操作失败";
  const readable = message.includes("Timeout") ? "网页加载超时，请重试" : message.includes("browserType.launch") ? "浏览器启动失败" : message.includes("net::") ? "无法打开此网址，请检查网络或站点" : message;
  return NextResponse.json({ error: readable }, { status: 400 });
};

export async function POST(request: NextRequest) {
  if (process.env.NODE_ENV !== "development" && process.env.ENABLE_BROWSER_DEMO !== "true") return NextResponse.json({ error: "浏览器演示未启用" }, { status: 404 });
  try {
    const body = await request.json() as { action?: string; sessionId?: string; tabId?: string; url?: string; x?: number; y?: number; deltaY?: number; text?: string; key?: string; zoom?: number; query?: string; width?: number; height?: number };
    const origin = request.nextUrl.origin;
    if (body.action === "start") {
      const { id, session } = await createBrowserDemoSession(body.url, origin);
      return NextResponse.json({ sessionId: id, ...await browserDemoFrame(session) });
    }
    if (!body.sessionId || !/^[0-9a-f-]{36}$/i.test(body.sessionId)) throw new Error("浏览器会话无效");
    if (body.action === "close") {
      await closeBrowserDemoSession(body.sessionId);
      return NextResponse.json({ closed: true });
    }
    const session = getBrowserDemoSession(body.sessionId);
    if (body.action === "resize") {
      if (!Number.isFinite(body.width) || !Number.isFinite(body.height)) throw new Error("浏览器尺寸无效");
      await browserDemoResize(session, body.width!, body.height!);
    } else if (body.action === "new-tab") {
      await createBrowserDemoTab(session, body.url);
    } else if (body.action === "activate-tab") {
      if (!body.tabId) throw new Error("标签页不存在");
      activateBrowserDemoTab(session, body.tabId);
    } else if (body.action === "close-tab") {
      if (!body.tabId) throw new Error("标签页不存在");
      await closeBrowserDemoTab(session, body.tabId);
    } else if (body.action === "back") {
      await browserDemoGoBack(session);
    } else if (body.action === "forward") {
      await browserDemoGoForward(session);
    } else if (body.action === "zoom") {
      await browserDemoSetZoom(session, body.zoom ?? 100);
    } else if (body.action === "clear-data") {
      await browserDemoClearData(session);
    } else if (body.action === "find") {
      if (!body.query?.trim()) throw new Error("请输入查找内容");
      const found = await session.page.evaluate((query) => (window as unknown as { find: (text: string) => boolean }).find(query), body.query.trim());
      return NextResponse.json({ sessionId: body.sessionId, found, ...await browserDemoFrame(session) });
    } else if (body.action === "navigate") {
      if (!body.url) throw new Error("请输入网址");
      const url = await validateBrowserDemoUrl(body.url, session.origin);
      await session.page.goto(url, { waitUntil: "domcontentloaded", timeout: 45000 });
    } else if (body.action === "reload") {
      await session.page.reload({ waitUntil: "domcontentloaded", timeout: 45000 });
    } else if (body.action === "click") {
      if (!Number.isFinite(body.x) || !Number.isFinite(body.y)) throw new Error("点击位置无效");
      await session.page.mouse.click(Math.max(0, Math.min(session.viewport.width - 1, body.x!)), Math.max(0, Math.min(session.viewport.height - 1, body.y!)));
      await session.page.waitForTimeout(150);
    } else if (body.action === "scroll") {
      await session.page.mouse.move(Math.max(0, Math.min(session.viewport.width - 1, body.x ?? session.viewport.width / 2)), Math.max(0, Math.min(session.viewport.height - 1, body.y ?? session.viewport.height / 2)));
      await session.page.mouse.wheel(0, Math.max(-1000, Math.min(1000, body.deltaY ?? 0)));
      await session.page.waitForTimeout(100);
    } else if (body.action === "type") {
      if (!body.text || body.text.length > 500) throw new Error("单次输入不能超过 500 字");
      await session.page.keyboard.type(body.text);
    } else if (body.action === "press") {
      const allowed = new Set(["Enter", "Tab", "Backspace", "Delete", "Escape", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"]);
      if (!body.key || !allowed.has(body.key)) throw new Error("不支持此按键");
      await session.page.keyboard.press(body.key);
    } else if (body.action !== "snapshot") {
      throw new Error("不支持此浏览器操作");
    }
    return NextResponse.json({ sessionId: body.sessionId, ...await browserDemoFrame(session) });
  } catch (error) {
    return failed(error);
  }
}
