"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Bot, CheckCircle2, Loader2, ChevronRight } from "lucide-react";
import { delegatedRuns } from "@/lib/conversation-trace/delegated-runs";
import { DelegatedConversation } from "./delegated-conversation";
import { DebugChatComposer } from "@/components/claw-hub-next/debug-chat-composer";
import { TurnRunFooter } from "@/components/conversation-trace/turn-run-footer";
import { mockTurnRun, type Scenario, type TurnRun } from "@/lib/conversation-trace/data";
import type { ClawDetailData } from "@/lib/mock/claw-hub-next";

type Turn = { id: string; question: string; answer: string; run: TurnRun; scenario?: Scenario };
const scenarios: Record<Scenario, string> = { single: "正常执行", multiple: "多条 Trace", failed: "执行失败", unknown: "Token 未获取", missing: "无 Trace", error: "Trace 查询失败" };
function seedTurns(detail: ClawDetailData): Turn[] {
  return [
    { id: `${detail.overview.id}-turn-1`, question: "使用数据源二，查询各部门的设备数量，并汇总异常情况。", answer: "已完成数据查询与核对，共统计 5 个部门、268 台设备。\n\n研发部：96 台；生产部：82 台；运维部：45 台；财务部：27 台；综合部：18 台。\n\n其中 12 台设备处于离线状态，另有 3 台设备的责任人信息缺失。建议优先核查生产部的 7 台离线设备。", scenario: "multiple" as const },
    { id: `${detail.overview.id}-turn-2`, question: "把生产部的异常设备单独列出来，给我处理建议。", answer: "生产部共有 7 台离线设备：\n\n• PROD-021～PROD-024：最近心跳中断，建议检查接入网络与采集服务。\n• PROD-037、PROD-052：已超过维护周期，建议联系设备负责人安排检查。\n• PROD-068：责任人信息缺失，建议先补齐资产归属，再确认设备状态。\n\n已生成异常设备清单，可交由运维人员复核。", scenario: "single" as const },
  ].map(t => ({ ...t, run: mockTurnRun(t.id, detail.overview.name, t.scenario) }));
}

/** Lives inside the existing workbench's preview/debug pane. */
export function DebugConversation({ detail, fresh = false, multiAgent = false }: { detail: ClawDetailData; fresh?: boolean; multiAgent?: boolean }) {
  const [turns, setTurns] = useState<Turn[]>(() => fresh ? [] : seedTurns(detail));
  const [selectedDelegation, setSelectedDelegation] = useState<{turnId: string; agentId: string} | null>(null);
  const delegations = multiAgent ? turns.flatMap(t => delegatedRuns(t.id, t.run.status, t.scenario)) : [];
  const selectedChild = delegations.find(child => child.id === selectedDelegation?.agentId);
  const [draft, setDraft] = useState("");
  const [scenario, setScenario] = useState<Scenario>("single");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const bottom = useRef<HTMLDivElement>(null);
  const mainScroll = useRef<HTMLDivElement>(null);
  const mainScrollTop = useRef(0);
  const delegationTrigger = useRef<HTMLButtonElement | null>(null);
  useLayoutEffect(() => {
    if (!selectedChild && mainScroll.current) {
      mainScroll.current.scrollTop = mainScrollTop.current;
      delegationTrigger.current?.focus({ preventScroll: true });
    }
  }, [selectedChild?.id]);
  const running = turns.some(t => t.run.status === "running");
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);
  function send() {
    if (!draft.trim() || running) return;
    const id = crypto.randomUUID();
    const run = mockTurnRun(id, detail.overview.name, scenario);
    setTurns(old => [...old, { id, scenario, question: draft.trim(), answer: "正在识别查询意图，调用数据源并整理分析结果…", run: { ...run, status: "running" } }]);
    setDraft("");
    timer.current = setTimeout(() => {
      setTurns(old => old.map(t => t.id === id ? { ...t, run, answer: scenario === "failed" ? "本轮执行失败：数据源查询超时。已保留意图识别和查询阶段的执行记录，可通过 Trace 查看失败节点。" : "已完成本轮分析。生产部的 7 台离线设备中，4 台需要检查网络连接，2 台需要维护，1 台需要补充责任人信息。\n\n建议先核查网络与采集服务，再按设备负责人分配处理任务。" } : t));
    }, multiAgent ? 6000 : 1500);
    setTimeout(() => bottom.current?.scrollIntoView({ behavior: "smooth", block: "nearest" }), 50);
  }
  return <div className="flex h-full min-h-0 flex-col bg-slate-50" onClick={e => e.stopPropagation()}>
    {selectedChild && <DelegatedConversation key={selectedChild.id} item={selectedChild} onClose={() => setSelectedDelegation(null)}/>}
    <div className={selectedChild ? "hidden" : "flex h-full min-h-0 flex-col"}>
    <div ref={mainScroll} className="min-h-0 flex-1 overflow-y-auto px-6 py-6">
      <div className="mx-auto max-w-4xl space-y-7">
        {turns.length ? <p className="text-center text-xs text-slate-400">历史调试对话</p> : <p className="py-16 text-center text-sm text-slate-400">输入消息，开始新的调试对话</p>}
        {turns.map(t => <article key={t.id}>
          <div className="mb-5 flex justify-end"><p className="max-w-full rounded-2xl border border-blue-100 bg-white px-4 py-3 text-sm leading-6 text-slate-700">{t.question}</p></div>
          <div className="mb-2 flex items-center gap-2 text-xs text-slate-500"><Bot size={16} className="text-blue-500"/>{detail.overview.name}</div>
          <div className={`mb-3 flex items-center gap-1.5 text-xs ${t.run.status === 'failed' ? 'text-red-500' : 'text-slate-400'}`}>{t.run.status === 'running' ? <Loader2 size={13} className="animate-spin"/> : <CheckCircle2 size={13}/>} {t.run.status === 'running' ? '执行中' : t.run.status === 'failed' ? '执行失败' : '执行完成'}</div>
          {multiAgent && <div className="mb-4 space-y-2 border-l border-slate-200 pl-3">
            {delegatedRuns(t.id, t.run.status, t.scenario).map(child => <button key={child.id} type="button" onClick={event => { mainScrollTop.current = mainScroll.current?.scrollTop ?? 0; delegationTrigger.current = event.currentTarget; setSelectedDelegation({turnId:t.id,agentId:child.id}); }} className="flex w-full items-center gap-2 rounded px-2 py-1.5 text-left text-xs text-slate-500 hover:bg-blue-50 hover:text-blue-600" aria-label={`查看${child.name}子智能体会话`}>
              {child.run.status === 'running' ? <Loader2 size={13} className="animate-spin"/> : <CheckCircle2 size={13}/>}
              <span>{child.name} 子智能体{child.run.status === 'running' ? '执行中…' : child.run.status === 'failed' ? '执行失败' : '执行完成'}</span><ChevronRight size={13} className="shrink-0"/>
            </button>)}
          </div>}
          <p className="whitespace-pre-line text-sm leading-7 text-slate-800">{t.answer}</p>
          <TurnRunFooter run={t.run}/>
        </article>)}
        <div ref={bottom}/>
      </div>
    </div>
    <div className="shrink-0 border-t border-slate-200 px-5 py-4">
      <div className="mx-auto max-w-4xl">
        <div className="mb-2 flex items-center gap-2 text-xs text-slate-400"><span>模拟运行</span><select aria-label="模拟运行场景" value={scenario} disabled={running} onChange={e => setScenario(e.target.value as Scenario)} className="rounded border border-slate-200 bg-white px-2 py-1 text-slate-500">{Object.entries(scenarios).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></div>
        <DebugChatComposer detail={detail} value={draft} onChange={setDraft} onSend={send} isBusy={running} onInterrupt={() => { if(timer.current) clearTimeout(timer.current); setTurns(old => old.map(t => t.run.status === 'running' ? {...t, answer: '本轮执行已停止，可查看停止前生成的执行记录。', run: {...t.run, status: 'failed'}} : t)); }}/>
      </div>
    </div>
    </div>
  </div>;
}
