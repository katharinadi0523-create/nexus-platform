"use client";
import { createContext, useContext, useLayoutEffect, useMemo, useState, type ReactNode } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { Braces, ChevronDown, ChevronLeft, ChevronRight, Clock3, Copy, CheckCircle2, X, SearchX } from 'lucide-react';
import { toast } from 'sonner';
import { mockTurnRun, totalTokens, type TurnRun, type Span } from '@/lib/conversation-trace/data';

export const DebugRunContext = createContext(false);
export function DebugRunScope({ children }: { children: ReactNode }) { return <DebugRunContext.Provider value>{children}</DebugRunContext.Provider>; }
export function DebugRunFooter({ id, agent }: { id: string; agent: string }) {
  const enabled = useContext(DebugRunContext);
  const run = useMemo(() => mockTurnRun(`${agent}:${id}`, agent, id.length % 3 === 0 ? 'multiple' : 'single'), [id, agent]);
  return enabled ? <TurnRunFooter run={run} /> : null;
}
async function copy(value: string) { try { await navigator.clipboard.writeText(value); toast.success('已复制'); } catch { toast.error('复制失败，请重试'); } }
export function TurnRunFooter({ run }: { run: TurnRun }) {
  const [open, setOpen] = useState(false);
  const [workspace, setWorkspace] = useState<HTMLElement | null>(null);
  if (run.status === 'running') return null;
  const tokens = totalTokens(run);
  return <div className="mt-3 flex items-center justify-end gap-3 text-xs text-slate-400" onClick={e => e.stopPropagation()}>
    <span title="本轮全部模型调用的输入与输出 Token 总和，按调用 ID 去重"><span className="text-slate-500 tabular-nums">{tokens === null ? '—' : tokens.toLocaleString('en-US')} tokens</span></span><span className="text-slate-200">|</span>
    <button className="text-blue-600 hover:underline" onClick={event => { setWorkspace(event.currentTarget.closest<HTMLElement>("[data-trace-workspace]")); setOpen(true); }}>查看 Trace</button>
    <TracePanel key={open ? 'open' : 'closed'} run={run} open={open} onOpenChange={setOpen} workspace={workspace} />
  </div>;
}
function NodeIcon({ type, large = false }: { type: string; large?: boolean }) { return <span className={`inline-flex shrink-0 items-center justify-center rounded ${large ? 'h-10 w-10 rounded-xl' : 'h-[18px] w-[18px]'} ${type === 'model' ? 'bg-violet-600' : type === 'graph' ? 'bg-teal-500' : type === 'prompt' ? 'bg-amber-400' : 'bg-[#9d99f5]'} text-white`}><Braces size={large ? 20 : 12}/></span>; }
function EmptyRun() { return <div className="flex h-full min-h-80 flex-col items-center justify-center px-5 text-center"><div className="relative mb-8 flex h-36 w-44 items-center justify-center"><div className="absolute left-2 top-0 flex h-14 w-14 items-center justify-center rounded-full bg-violet-200 text-3xl text-violet-600">✦</div><SearchX className="mt-8 h-24 w-24 text-slate-300" strokeWidth={1}/></div><h3 className="text-2xl font-semibold text-[#252938]">未找到上报的数据</h3><p className="mt-4 text-sm text-slate-400">请尝试在SDK数据上报时，写入Input和Output信息</p></div>; }
function JsonTree({ value, name }: { value: unknown; name?: string }) {
  if (value !== null && typeof value === 'object') {
    const entries = Object.entries(value);
    return <details open className="ml-2 border-l border-slate-200 pl-3"><summary className="cursor-pointer text-slate-500">{name && <span className="text-slate-700">{name}: </span>}{Array.isArray(value) ? '[' : '{'} <span className="text-xs italic text-slate-400">{entries.length} Items</span></summary><div className="space-y-1 py-1">{entries.map(([key, child]) => <JsonTree key={key} name={key} value={child}/>)}</div><span className="text-slate-400">{Array.isArray(value) ? ']' : '}'}</span></details>;
  }
  return <div className="break-words pl-2">{name && <span className="text-slate-600">&quot;{name}&quot;: </span>}<span className={typeof value === 'number' ? 'text-sky-500' : 'text-orange-600'}>{JSON.stringify(value)}</span></div>;
}
function TraceDataBlock({ label, content }: { label: string; content?: string }) {
  const [format, setFormat] = useState('TEXT');
  let parsed: unknown = content;
  try { parsed = JSON.parse(content ?? '{}'); } catch { /* Plain text remains visible. */ }
  return <section><header className="mb-3 flex items-center gap-3"><h4 className="text-base font-semibold text-black">{label}</h4><button aria-label={`复制 ${label}`} onClick={() => copy(content ?? '')}><Copy size={14}/></button><div className="ml-auto flex rounded-lg bg-slate-100 p-1">{['TEXT','JSON'].map(mode => <button key={mode} onClick={() => setFormat(mode)} className={`rounded px-2 py-1 text-xs ${format === mode ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500'}`}>{mode}</button>)}</div></header><div className="overflow-auto rounded-lg border border-[#e9eaf2] p-4 font-mono text-xs leading-6">{format === 'TEXT' ? <JsonTree value={parsed}/> : <pre className="whitespace-pre-wrap break-words text-slate-700">{JSON.stringify(parsed,null,2)}</pre>}</div></section>;
}
export function TracePanel({ run, open, onOpenChange, workspace }: { run: TurnRun; open: boolean; onOpenChange: (open: boolean) => void; workspace?: HTMLElement | null }) {
  const [bounds, setBounds] = useState<{top:number;left:number;width:number;height:number} | null>(null);
  useLayoutEffect(() => {
    if (!open) return;
    // The title bar varies with wrapping and browser zoom: measure the workspace itself.
    const measure = () => {
      const rect = workspace?.getBoundingClientRect();
      const top = Math.max(0, rect?.top ?? 0);
      const left = Math.max(0, rect?.left ?? 0);
      const right = Math.min(window.innerWidth, rect?.right ?? window.innerWidth);
      const bottom = Math.min(window.innerHeight, rect?.bottom ?? window.innerHeight);
      setBounds({top, left, width:Math.max(0,right-left), height:Math.max(0,bottom-top)});
    };
    measure();
    const observer = new ResizeObserver(measure);
    if (workspace) observer.observe(workspace);
    if (workspace?.parentElement) observer.observe(workspace.parentElement);
    window.addEventListener('resize', measure);
    window.addEventListener('scroll', measure, true);
    return () => {observer.disconnect(); window.removeEventListener('resize',measure); window.removeEventListener('scroll',measure,true);};
  }, [open, workspace]);
  const panelWidth = bounds ? bounds.width * (bounds.width >= 1280 ? 0.7 : bounds.width >= 768 ? 0.85 : 1) : 0;
  const panelStyle = bounds ? {top:bounds.top, left:bounds.left + bounds.width - panelWidth, width:panelWidth, height:bounds.height} : {visibility:'hidden' as const};
  const overlayStyle = bounds ?? {visibility:'hidden' as const};
  const traces = useMemo(() => [...run.traces].sort((a,b) => a.start.localeCompare(b.start)), [run]);
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState(0);
  const [tab, setTab] = useState('Run');
  const [collapsed, setCollapsed] = useState<Set<number>>(new Set());
  const [retrying, setRetrying] = useState(false);
  const trace = traces[index];
  const span = trace?.spans[selected];
  function navigate(next: number) { setIndex(next); setSelected(0); setCollapsed(new Set()); setTab('Run'); }
  function visible(i: number, node: Span) { return ![...collapsed].some(parent => parent < i && trace.spans[parent].depth < node.depth && !trace.spans.slice(parent+1,i).some(n => n.depth <= trace.spans[parent].depth)); }
  return <Dialog.Root open={open} onOpenChange={onOpenChange}><Dialog.Portal><Dialog.Overlay style={overlayStyle} className="fixed z-[100] bg-black/50"/><Dialog.Content style={panelStyle} aria-describedby={undefined} onClick={e=>e.stopPropagation()} onKeyDown={e=>e.stopPropagation()} className="fixed z-[101] flex min-h-0 min-w-0 overflow-hidden flex-col bg-white text-sm text-slate-700 shadow-xl outline-none">
    <header className="flex h-[72px] shrink-0 items-center gap-2 border-b border-[#e9eaf2] px-6"><NodeIcon type="workflow" large/><Dialog.Title className="ml-1 truncate text-lg font-semibold text-black">{trace?.name ?? 'Trace 详情'}</Dialog.Title>{trace && !run.queryError && <button onClick={()=>copy(trace.id)} title={trace.id} className="ml-2 flex items-center gap-3 text-sm">Trace ID <Copy size={14}/></button>}<div className="ml-auto flex items-center gap-5">{traces.length > 1 && !run.queryError && <><button disabled={!index} className="flex items-center gap-1 disabled:opacity-30" onClick={()=>navigate(index-1)}><ChevronLeft size={16}/>上一条</button><span className="text-xs tabular-nums text-slate-400">{index+1} / {traces.length}</span><button disabled={index === traces.length-1} className="flex items-center gap-1 disabled:opacity-30" onClick={()=>navigate(index+1)}>下一条<ChevronRight size={16}/></button></>}<span className="h-4 border-l"/><Dialog.Close aria-label="关闭 Trace" className="rounded p-1 hover:bg-slate-100"><X size={20}/></Dialog.Close></div></header>
    {run.queryError || !trace ? <div role="status" className="flex flex-1 flex-col items-center justify-center gap-4"><SearchX size={56} className="text-slate-300"/><h3 className="text-lg font-semibold">{run.queryError ? 'Trace 查询失败' : '暂无 Trace 记录'}</h3><p className="text-slate-400">{run.queryError ? '暂时无法获取本轮执行记录，请稍后重试。' : '本轮对话未生成 Trace 记录。'}</p>{run.queryError && <button disabled={retrying} className="rounded border px-4 py-2 text-blue-600" onClick={()=>{setRetrying(true); window.setTimeout(()=>{setRetrying(false); toast.error('查询失败，请稍后重试');},600);}}>{retrying ? '查询中…' : '重新查询'}</button>}</div> : <div className="flex min-h-0 flex-1 overflow-x-auto"><aside className="w-[30%] min-w-[260px] max-w-[405px] shrink-0 overflow-y-auto border-r border-[#e9eaf2]"><h2 className="flex h-[77px] items-center px-6 text-lg font-semibold text-black">调用树</h2>{trace.spans.map((node,i)=>visible(i,node) && <div key={node.id} className={selected===i ? 'bg-[#f0f0ff]' : 'hover:bg-slate-50'}><div className="flex items-center pr-2" style={{paddingLeft:24+node.depth*27}}><button onClick={()=>setSelected(i)} className="flex min-w-0 flex-1 items-center gap-1 py-2 text-left"><NodeIcon type={node.type}/><span className="truncate">{node.name}</span>{['model','graph','prompt'].includes(node.type) && <span className="rounded bg-[#e9eaf2] px-1 text-xs">{node.type}</span>}</button>{trace.spans[i+1]?.depth>node.depth && <button aria-label={`${collapsed.has(i)?'展开':'折叠'} ${node.name}`} className="p-1" onClick={()=>setCollapsed(old=>{const next=new Set(old); if(next.has(i)) next.delete(i); else next.add(i); return next;})}>{collapsed.has(i)?<ChevronRight size={14}/>:<ChevronDown size={14}/>}</button>}</div><div className={`flex items-center gap-1 pb-2 text-xs ${node.failed?'text-red-500':node.latency>10000?'text-amber-600':'text-emerald-600'}`} style={{paddingLeft:46+node.depth*27}}><Clock3 size={12}/>{node.latency ? `${(node.latency/1000).toFixed(2)}s`:'0ms'}{node.type==='model' && <span className="ml-2 text-slate-500">▣ {(node.inputTokens??0)+(node.outputTokens??0)}</span>}</div></div>)}</aside>
    <section className="flex min-w-[550px] flex-1 flex-col"><div className="flex h-[77px] shrink-0 items-center gap-2 px-6"><NodeIcon type={span.type} large/><h3 className="text-lg font-semibold">{span.name}</h3></div><div className="flex h-12 shrink-0 gap-8 border-b border-[#e9eaf2] px-6">{['Run','Metadata'].map(t=><button key={t} onClick={()=>setTab(t)} className={`border-b-2 px-1 ${tab===t?'border-blue-600 font-medium text-black':'border-transparent text-zinc-500'}`}>{t}</button>)}</div><div className="flex min-h-0 flex-1"><main className="min-w-0 flex-1 overflow-y-auto">{tab==='Metadata'?<dl className="grid grid-cols-[120px_1fr] gap-5 p-6">{Object.entries({TraceID:trace.id,SpanID:span.id,Name:span.name,Type:span.type,StartTime:trace.start}).map(([k,v])=><div key={k} className="contents"><dt className="text-slate-400">{k}</dt><dd className="break-all font-mono text-xs">{v}</dd></div>)}</dl>:span.input?<div className="space-y-6 p-6">{[['Input',span.input],['Output',span.output]].map(([k,v])=><TraceDataBlock key={`${span.id}-${k}`} label={k!.toLowerCase()} content={v}/>)}</div>:<EmptyRun/>}</main><aside className="w-[200px] shrink-0 space-y-5 overflow-y-auto border-l border-[#e9eaf2] p-[18px] text-sm"><div><p className="mb-1 text-[#aeb4c8]">Status</p><span className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-xs ${span.failed?'bg-red-50 text-red-600':'bg-emerald-50 text-emerald-700'}`}><CheckCircle2 size={12}/>{span.failed?'Error':'Success'}</span></div>{[['StatusCode',span.failed?'500':'0'],['SpanID',span.id],['Type',span.type],['Latency',`${span.latency.toLocaleString('en-US')}ms`],['StartTime',trace.start]].map(([k,v])=><div key={k}><p className="mb-1 text-[#aeb4c8]">{k}</p><div className="flex items-center gap-2"><span className="truncate" title={v}>{v}</span>{k==='SpanID' && <button aria-label="复制 Span ID" onClick={()=>copy(v)}><Copy size={13}/></button>}</div></div>)}</aside></div></section></div>}
  </Dialog.Content></Dialog.Portal></Dialog.Root>;
}
