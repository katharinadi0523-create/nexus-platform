"use client";

import { useEffect, useRef } from 'react';
import { CheckCircle2, Loader2, X, Copy } from 'lucide-react';
import { toast } from 'sonner';
import { TurnRunFooter } from './turn-run-footer';
import type { DelegatedRun } from '@/lib/conversation-trace/delegated-runs';

export function DelegatedConversation({ item, onClose }: { item: DelegatedRun; onClose: () => void }) {
  const closeButton = useRef<HTMLButtonElement>(null);
  useEffect(() => { closeButton.current?.focus({ preventScroll: true }); }, []);
  const running = item.run.status === 'running';
  const failed = item?.run.status === 'failed';
  return <section aria-label={`${item.name}子智能体会话`} onClick={e => e.stopPropagation()} className="flex h-full min-h-0 w-full flex-col bg-white">
        <header className="flex h-16 shrink-0 items-center gap-3 border-b border-slate-200 px-5">
          <h3 className="text-sm font-medium text-slate-800">{item.name}</h3>
          <span className={`ml-auto flex items-center gap-1.5 text-xs ${failed ? 'text-red-500' : 'text-slate-400'}`}>
            {running ? <Loader2 size={14} className="animate-spin"/> : <CheckCircle2 size={14}/>}
            {running ? '子智能体执行中…' : failed ? '执行失败' : '执行完成'}
          </span>
          <button type="button" ref={closeButton} onClick={onClose} aria-label="返回主对话" title="返回主对话" className="rounded p-1 text-slate-500 hover:bg-slate-100"><X size={18}/></button>
        </header>
        <main className="min-h-0 flex-1 overflow-y-auto p-5">
          <p className="mb-2 text-xs text-slate-400">主智能体委派任务</p>
          <p className="mb-6 rounded-xl bg-slate-50 p-4 text-sm leading-6 text-slate-700">{item?.task}</p>
          <p className="mb-3 text-xs text-slate-400">{item?.name}</p>
          <p className="whitespace-pre-line text-sm leading-7 text-slate-800">{running ? '正在读取委派任务，查询相关数据并交叉核对结果…' : failed ? '本次查询未全部完成，部分数据源请求超时。已保留执行记录，可查看 Trace 定位失败原因。' : item?.answer}</p>
          {item && !running && <>
            <TurnRunFooter run={item.run}/>
            <div className="mt-4 border-t border-slate-100 pt-3"><button aria-label="复制子智能体回复" className="text-slate-400 hover:text-blue-600" onClick={async () => {try {await navigator.clipboard.writeText(failed ? '本次查询未全部完成，部分数据源请求超时。' : item.answer);toast.success('已复制');} catch {toast.error('复制失败，请重试');}}}><Copy size={14}/></button></div>
          </>}
        </main>
        <footer className="shrink-0 border-t border-slate-100 px-5 py-3 text-center text-xs text-slate-400">子智能体会话只读 · 由主智能体委派</footer>
  </section>;
}
