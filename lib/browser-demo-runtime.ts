import "server-only";

import { existsSync } from "node:fs";
import { lookup } from "node:dns/promises";
import { isIP } from "node:net";
import { chromium, type Browser, type BrowserContext, type Page } from "playwright-core";

type DemoTab = { id: string; page: Page; history: string[]; index: number; zoom: number };
export type DemoSession = { context: BrowserContext; page: Page; tabs: Map<string, DemoTab>; activeTabId: string; usedAt: number; origin: string; viewport: { width: number; height: number } };
type DemoRuntime = { browser?: Promise<Browser>; sessions: Map<string, DemoSession> };

const runtime: DemoRuntime = (globalThis as typeof globalThis & { __clawBrowserDemo?: DemoRuntime }).__clawBrowserDemo ??= { sessions: new Map<string, DemoSession>() };
export const BROWSER_DEMO_VIEWPORT = { width: 1280, height: 720 };
const IDLE_MS = 20 * 60 * 1000;

function isPrivateIp(address: string) {
  if (isIP(address) === 4) {
    const [a, b] = address.split(".").map(Number);
    return a === 0 || a === 10 || a === 127 || a >= 224 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 100 && b >= 64 && b <= 127);
  }
  const normalized = address.toLowerCase();
  return normalized === "::1" || normalized === "::" || normalized.startsWith("fc") || normalized.startsWith("fd") || normalized.startsWith("fe80") || normalized.startsWith("::ffff:127.") || normalized.startsWith("::ffff:10.") || normalized.startsWith("::ffff:192.168.");
}

export async function validateBrowserDemoUrl(raw: string, origin: string) {
  const url = new URL(raw);
  if (url.protocol !== "https:" && url.protocol !== "http:") throw new Error("仅支持 http 或 https 网址");
  if (url.username || url.password) throw new Error("网址中不能包含账号或密码");
  const demoOrigin = new URL(origin);
  if (url.origin === demoOrigin.origin && (url.pathname === "/browser-demo-site" || url.pathname.startsWith("/_next/") || url.pathname === "/favicon.ico")) return url.toString();
  if (url.hostname === "localhost" || url.hostname.endsWith(".localhost")) throw new Error("此演示不打开本机或内网网址");
  const addresses = isIP(url.hostname) ? [{ address: url.hostname }] : await lookup(url.hostname, { all: true });
  if (!addresses.length || addresses.some(({ address }) => isPrivateIp(address))) throw new Error("此演示不打开本机或内网网址");
  return url.toString();
}

async function getBrowser() {
  const macChrome = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
  runtime.browser ??= chromium.launch({
    executablePath: process.env.CLAW_DEMO_CHROME_PATH || (process.platform === "darwin" && existsSync(macChrome) ? macChrome : undefined),
    headless: true,
    args: ["--no-sandbox"],
  }).catch((error) => { runtime.browser = undefined; throw error; });
  return runtime.browser;
}

async function pruneSessions() {
  const now = Date.now();
  for (const [id, session] of runtime.sessions) {
    if (now - session.usedAt > IDLE_MS) {
      runtime.sessions.delete(id);
      await session.context.close().catch(() => undefined);
    }
  }
}

export async function createBrowserDemoSession(rawUrl: string | undefined, origin: string) {
  await pruneSessions();
  if (runtime.sessions.size >= 20) throw new Error("演示浏览器已达到并发上限，请稍后再试");
  const url = rawUrl ? await validateBrowserDemoUrl(rawUrl, origin) : undefined;
  const context = await (await getBrowser()).newContext({ viewport: BROWSER_DEMO_VIEWPORT, deviceScaleFactor: 1 });
  await context.route("**/*", async (route: import("playwright-core").Route) => {
    try {
      await validateBrowserDemoUrl(route.request().url(), origin);
      await route.continue();
    } catch {
      await route.abort();
    }
  });
  const page = await context.newPage();
  const tabId = crypto.randomUUID();
  const id = crypto.randomUUID();
  const session: DemoSession = { context, page, tabs: new Map([[tabId, { id: tabId, page, history: url ? [] : ["about:blank"], index: 0, zoom: 100 }]]), activeTabId: tabId, usedAt: Date.now(), origin, viewport: { ...BROWSER_DEMO_VIEWPORT } };
  runtime.sessions.set(id, session);
  try {
    if (url) await page.goto(url, { waitUntil: "domcontentloaded", timeout: 45000 });
    return { id, session };
  } catch (error) {
    runtime.sessions.delete(id);
    await context.close().catch(() => undefined);
    throw error;
  }
}

export function getBrowserDemoSession(id: string) {
  const session = runtime.sessions.get(id);
  if (!session) throw new Error("浏览器会话已结束，请重新打开");
  session.usedAt = Date.now();
  return session;
}

export async function closeBrowserDemoSession(id: string) {
  const session = runtime.sessions.get(id);
  runtime.sessions.delete(id);
  await session?.context.close().catch(() => undefined);
}

export async function browserDemoFrame(session: DemoSession) {
  const currentTab = session.tabs.get(session.activeTabId)!;
  const currentUrl = session.page.url();
  if (currentTab.history[currentTab.index] !== currentUrl) {
    currentTab.history = [...currentTab.history.slice(0, currentTab.index + 1), currentUrl];
    currentTab.index = currentTab.history.length - 1;
  }
  if (currentTab.zoom !== 100 && currentUrl !== "about:blank") {
    await session.page.evaluate((value) => { document.documentElement.style.zoom = `${value}%`; }, currentTab.zoom);
  }
  const screenshot = await session.page.screenshot({ type: "jpeg", quality: 72, animations: "disabled" });
  const tabs = await Promise.all([...session.tabs.values()].map(async (tab) => ({ id: tab.id, url: tab.page.url(), title: (await tab.page.title()) || "新标签页" })));
  return { url: currentUrl, title: (await session.page.title()) || "新标签页", image: `data:image/jpeg;base64,${screenshot.toString("base64")}`, width: session.viewport.width, height: session.viewport.height, tabs, activeTabId: session.activeTabId, canGoBack: currentTab.index > 0, canGoForward: currentTab.index < currentTab.history.length - 1, zoom: currentTab.zoom };
}

export async function browserDemoResize(session: DemoSession, width: number, height: number) {
  const viewport = { width: Math.max(360, Math.min(2400, Math.round(width))), height: Math.max(320, Math.min(1800, Math.round(height))) };
  if (viewport.width === session.viewport.width && viewport.height === session.viewport.height) return;
  session.viewport = viewport;
  await Promise.all([...session.tabs.values()].map(({ page }) => page.setViewportSize(viewport)));
}

export async function createBrowserDemoTab(session: DemoSession, rawUrl?: string) {
  if (session.tabs.size >= 8) throw new Error("最多打开 8 个标签页");
  const url = rawUrl ? await validateBrowserDemoUrl(rawUrl, session.origin) : undefined;
  const page = await session.context.newPage();
  const id = crypto.randomUUID();
  const tab: DemoTab = { id, page, history: rawUrl ? [] : ["about:blank"], index: 0, zoom: 100 };
  session.tabs.set(id, tab);
  session.activeTabId = id;
  session.page = page;
  if (url) await page.goto(url, { waitUntil: "domcontentloaded", timeout: 45000 });
}

export function activateBrowserDemoTab(session: DemoSession, tabId: string) {
  const tab = session.tabs.get(tabId);
  if (!tab) throw new Error("标签页不存在");
  session.activeTabId = tabId;
  session.page = tab.page;
}

export async function closeBrowserDemoTab(session: DemoSession, tabId: string) {
  const tab = session.tabs.get(tabId);
  if (!tab) throw new Error("标签页不存在");
  const ids = [...session.tabs.keys()];
  const index = ids.indexOf(tabId);
  session.tabs.delete(tabId);
  await tab.page.close();
  if (!session.tabs.size) await createBrowserDemoTab(session);
  else if (session.activeTabId === tabId) activateBrowserDemoTab(session, ids[index - 1] ?? ids[index + 1]!);
}

export async function browserDemoGoBack(session: DemoSession) {
  const tab = session.tabs.get(session.activeTabId)!;
  if (!tab.index) return;
  await tab.page.goBack({ waitUntil: "domcontentloaded", timeout: 45000 });
  tab.index -= 1;
}

export async function browserDemoGoForward(session: DemoSession) {
  const tab = session.tabs.get(session.activeTabId)!;
  if (tab.index >= tab.history.length - 1) return;
  await tab.page.goForward({ waitUntil: "domcontentloaded", timeout: 45000 });
  tab.index += 1;
}

export async function browserDemoSetZoom(session: DemoSession, zoom: number) {
  const tab = session.tabs.get(session.activeTabId)!;
  tab.zoom = Math.max(50, Math.min(200, zoom));
  await tab.page.evaluate((value) => { document.documentElement.style.zoom = `${value}%`; }, tab.zoom);
}

export async function browserDemoClearData(session: DemoSession) {
  await session.context.clearCookies();
  for (const tab of session.tabs.values()) {
    await tab.page.evaluate(() => { localStorage.clear(); sessionStorage.clear(); }).catch(() => undefined);
    const cdp = await session.context.newCDPSession(tab.page);
    await cdp.send("Network.clearBrowserCache");
    await cdp.detach();
  }
}
