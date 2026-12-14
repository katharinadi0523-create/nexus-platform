"use client";

import { useState } from "react";
import { ArrowRight, BookOpen, CircleHelp, FolderOpen, Search, Sparkles, Timer } from "lucide-react";

const pages = [
  { id: "home", title: "首页" },
  { id: "guide", title: "入门指南" },
  { id: "faq", title: "常见问题" },
] as const;
type PageId = typeof pages[number]["id"];

const guides = [
  { title: "从一个任务开始", description: "描述目标、交付格式和已有材料，让 Claw 先理解要完成的工作。", icon: Sparkles, href: "?page=guide" },
  { title: "整理工作空间", description: "把相关文件放在同一工作空间，方便查看资料和最终产物。", icon: FolderOpen, href: "?page=guide" },
  { title: "设置定时任务", description: "将需要重复执行的工作安排到固定时间，并在会话中查看结果。", icon: Timer, href: "?page=guide" },
  { title: "查看常见问题", description: "了解任务进度、文件和会话的基本使用方式。", icon: CircleHelp, href: "?page=faq" },
];
const questions = [
  ["怎样让任务要求更清楚？", "说明希望完成的结果、可用材料和交付形式。如果有固定模板，可以一并提供。"],
  ["在哪里查看生成的文件？", "进入任务会话后，可以从右侧的产物区域查看本次生成的文件。"],
  ["如何继续之前的任务？", "从左侧会话列表打开原会话，补充新的要求或材料即可。"],
];

export function BrowserDemoSite({ page }: { page: PageId }) {
  const [query, setQuery] = useState("");
  const visibleGuides = guides.filter((item) => !query || `${item.title}${item.description}`.toLowerCase().includes(query.toLowerCase()));
  const visibleQuestions = questions.filter((item) => !query || item.join("").toLowerCase().includes(query.toLowerCase()));

  return (
    <div className="min-h-screen bg-[#f7f9fc] text-slate-800">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-5">
          <a href="?page=home" className="flex items-center gap-2.5 text-sm font-semibold"><span className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-600 text-white"><BookOpen className="h-4 w-4" /></span>Claw 使用指南</a>
          <nav className="flex items-center gap-1 text-xs">{pages.map((item) => <a key={item.id} href={`?page=${item.id}`} className={`rounded-lg px-2.5 py-2 ${page === item.id ? "bg-blue-50 font-medium text-blue-700" : "text-slate-500 hover:bg-slate-50"}`}>{item.title}</a>)}</nav>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-5 py-10">
        {page === "home" ? <>
          <span className="text-xs font-medium tracking-wide text-blue-600">使用指南</span>
          <h1 className="mt-3 text-3xl font-semibold tracking-tight">把想法变成可交付的工作</h1>
          <p className="mt-3 max-w-xl text-sm leading-7 text-slate-500">从任务描述到文件交付，了解 Claw 的常用工作方式。</p>
          <label className="mt-8 flex h-11 max-w-xl items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 shadow-sm"><Search className="h-4 w-4 text-slate-400" /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="搜索使用指南" className="w-full text-sm outline-none placeholder:text-slate-400" /></label>
          <div className="mt-9 grid gap-4 sm:grid-cols-2">{visibleGuides.map(({ title, description, icon: Icon, href }) => <a key={title} href={href} className="group rounded-2xl border border-slate-200 bg-white p-5 shadow-sm hover:border-blue-200 hover:shadow-md"><Icon className="h-5 w-5 text-blue-600" /><h2 className="mt-5 text-base font-semibold">{title}</h2><p className="mt-2 min-h-12 text-sm leading-6 text-slate-500">{description}</p><span className="mt-4 inline-flex items-center gap-1 text-xs font-medium text-blue-600">阅读指南<ArrowRight className="h-3.5 w-3.5" /></span></a>)}</div>
          {visibleGuides.length === 0 ? <p className="mt-6 text-sm text-slate-500">没有找到相关内容。</p> : null}
        </> : page === "guide" ? <>
          <a href="?page=home" className="text-xs text-blue-600">使用指南 / 首页</a>
          <h1 className="mt-4 text-3xl font-semibold">入门指南</h1>
          <p className="mt-3 text-sm leading-7 text-slate-500">一个清楚的任务通常包含目标、资料和希望收到的结果。</p>
          <div className="mt-8 space-y-4">{[
            ["01", "描述目标", "说明要解决的问题和使用场景。例如：根据会议记录整理一份适合团队阅读的项目复盘。"],
            ["02", "提供材料", "添加已有文件、网页链接或必要的背景信息，并指出需要优先参考的内容。"],
            ["03", "核对结果", "查看会话中的处理过程和产物；如果有遗漏，继续补充具体的修改要求。"],
          ].map(([number, title, description]) => <section key={number} className="rounded-2xl border border-slate-200 bg-white p-5"><div className="text-xs font-medium text-blue-600">{number}</div><h2 className="mt-2 text-lg font-semibold">{title}</h2><p className="mt-2 text-sm leading-7 text-slate-500">{description}</p></section>)}</div>
          <a href="?page=faq" className="mt-8 inline-flex items-center gap-2 text-sm font-medium text-blue-600">查看常见问题 <ArrowRight className="h-4 w-4" /></a>
        </> : <>
          <a href="?page=home" className="text-xs text-blue-600">使用指南 / 首页</a>
          <h1 className="mt-4 text-3xl font-semibold">常见问题</h1>
          <label className="mt-8 flex h-11 items-center gap-2 rounded-xl border border-slate-200 bg-white px-4"><Search className="h-4 w-4 text-slate-400" /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="搜索问题" className="w-full text-sm outline-none" /></label>
          <div className="mt-6 space-y-4">{visibleQuestions.map(([question, answer]) => <section key={question} className="rounded-xl border border-slate-200 bg-white p-5"><h2 className="text-base font-semibold">{question}</h2><p className="mt-2 text-sm leading-7 text-slate-500">{answer}</p></section>)}</div>
          {visibleQuestions.length === 0 ? <p className="mt-6 text-sm text-slate-500">没有找到相关问题。</p> : null}
        </>}
      </main>
    </div>
  );
}

export type BrowserDemoSitePageId = PageId;
