"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, RotateCcw } from "lucide-react";
import { ComposerWithAgents } from "@/components/my-claw/chat/composer-with-agents";
import { ConversationNav } from "@/components/claw-client/conversation-nav";
import { UserMessageEvent } from "@/components/claw-client/conversation-events";
import { PersonalConversationShell } from "@/components/claw-client/personal-conversation-shell";
import type {
  ConversationPanelFile,
  ConversationPanelTask,
} from "@/components/claw-client/personal-conversation-side-panel";
import { getPersonalClawDetail } from "@/lib/mock/my-claw/personal-claw";
import type { MyClawSessionListItem } from "@/lib/mock/my-claw/types";
import { cn } from "@/lib/utils";
import { ExecutionTurn } from "./execution-turn";
import { PROCESS_DEMOS, type DemoTurn, type ProcessDemo } from "./demo-scripts";
import { NAV_HISTORY_DEMO, type HistoryProcessDemo } from "./nav-demo-script";
import type { RawItem, TurnState } from "./model";

interface Frame {
  turn: number;
  /** 本轮已出现的条目数。 */
  count: number;
  runningId: string | null;
  state: TurnState;
  at: number;
  note: string;
}

const DEMOS: HistoryProcessDemo[] = [...PROCESS_DEMOS, NAV_HISTORY_DEMO];

const RUNNABLE = new Set<RawItem["kind"]>(["thinking", "event", "delivery"]);

const BIO_STATS_SUBAGENT: ConversationPanelTask = {
  id: "bio-stats-reviewer",
  title: "生信统计审校助手",
  agentName: "生信统计审校助手",
  agentRole: "生物统计 · 差异表达复核",
  kind: "subagent",
  status: "done",
  durationLabel: "8s",
  updatedAt: "2026-12-06T00:00:00.000Z",
  rounds: [
    {
      id: "bio-round-1",
      label: "统计复核",
      prompt: "复核 GEO GSE149214（PC9 Erlotinib 11d vs Untreated）的 Wilcoxon 秩和检验 p-value、Benjamini-Hochberg 多重校验及过滤后细胞数统计口径。",
      elapsed: 8,
      state: "done",
      items: [
        {
          kind: "thinking",
          id: "bio-t1",
          seconds: 5,
          text: "读取主智能体生成的差异表达结果表与实验矩阵统计日志，逐一核对样本细胞数（1,078 vs 1,068）与 BH 校正阈值（padj < 0.05 且 |log2FC| >= 1）。",
        },
        {
          kind: "event",
          id: "bio-r1",
          tool: "read_file",
          category: "read",
          name: "读取「deg_all_genes_annotated.csv」",
          runningName: "正在读取「deg_all_genes_annotated.csv」",
          ok: true,
          detail: {
            type: "file",
            path: "deg_all_genes_annotated.csv",
            content: "gene,log2FC,padj,pct_untreated,pct_treated,panel,direction\nTGFB1,-1.92,8.1e-19,0.74,0.28,metastasis,down\nVEGFA,-1.28,1.2e-14,0.81,0.42,metastasis,down\nCD74,1.14,3.1e-11,0.34,0.69,immune,up",
          },
        },
        {
          kind: "event",
          id: "bio-c1",
          tool: "execute",
          category: "run",
          name: "运行统计审校脚本 verify_wilcoxon_bh.py",
          runningName: "正在校验 Wilcoxon + BH 校正结果",
          ok: true,
          detail: {
            type: "command",
            command: "python3 verify_wilcoxon_bh.py --matrix scrna_qc.h5ad --deg deg_all_genes_annotated.csv",
            output: "Total cells retained: 2,146 (Untreated: 1,078 / Treated: 1,068)\nDEGs (padj < 0.05, |log2FC| >= 1): 51 up, 607 down\nSNAI1 padj=0.41, ZEB2 padj=0.58 (ns) · Check PASSED",
            exitCode: 0,
          },
        },
        {
          kind: "answer",
          id: "bio-ans",
          text: "统计复核通过：总保留细胞 2,146 个（未处理 1,078 / 给药 1,068），Wilcoxon + BH 多重校验口径无误（51 上调 / 607 下调）；SNAI1/ZEB2 确未跨过显著性阈值，可作为 EMT 残留耐药依据。",
        },
      ],
    },
  ],
};

function buildFrames(demo: ProcessDemo): Frame[] {
  const frames: Frame[] = [];
  demo.turns.forEach((turn, turnIndex) => {
    turn.entries.forEach((entry, index) => {
      // 最终答复随结束帧一起出现。
      if (entry.silent || entry.item.kind === "answer") return;
      const item = entry.item;
      // silent 条目随前一个可见步骤一起出现。
      let count = index + 1;
      while (count < turn.entries.length && turn.entries[count].silent) count += 1;
      frames.push({
        turn: turnIndex,
        count,
        runningId: RUNNABLE.has(item.kind) ? item.id : null,
        state: item.kind === "clarify" ? "waiting" : item.kind === "interrupt" ? turn.end.state : "running",
        at: "at" in item && item.at !== undefined ? item.at : 0,
        note: entry.note ?? defaultNote(item),
      });
    });
    frames.push({ turn: turnIndex, count: turn.entries.length, runningId: null, state: turn.end.state, at: turn.end.at, note: turn.end.note });
  });
  // 中断条目本身就是结束态，去掉重复的结束帧。
  return frames.filter((frame, index) => {
    const prev = frames[index - 1];
    return !(prev && prev.turn === frame.turn && prev.count === frame.count && prev.state === frame.state);
  });
}

function defaultNote(item: RawItem) {
  switch (item.kind) {
    case "thinking":
      return "模型在思考：显示“正在思考”，状态行写“正在执行”";
    case "narration":
      return "Narration 原样显示，并在这里切一刀";
    case "event":
      return `运行中：状态行写“正在执行”，Segment Header 写“${item.runningName}”`;
    case "answer":
      return "最终答复放在 Delivery";
    default:
      return "";
  }
}

function itemsFor(turn: DemoTurn, count: number, answers: Record<string, string>): RawItem[] {
  return turn.entries.slice(0, count).map(({ item }) => {
    if (item.kind === "clarify" && answers[item.id]) return { ...item, answer: answers[item.id] };
    return item;
  });
}

export function ProcessDemoSessionPanel({ session }: { session: MyClawSessionListItem }) {
  const demo = useMemo(() => DEMOS.find((item) => item.id === session.id) ?? DEMOS[0], [session.id]);
  const frames = useMemo(() => buildFrames(demo), [demo]);
  const [cursor, setCursor] = useState(() => (demo.startAtEnd ? frames.length - 1 : 0));
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [pausedAt, setPausedAt] = useState<number | null>(null);
  const [draft, setDraft] = useState("");
  const detail = useMemo(() => getPersonalClawDetail(), []);
  const scrollRef = useRef<HTMLDivElement>(null);
  const frame = frames[cursor];

  const navTurns = useMemo(
    () => demo.turns.slice(0, frame.turn + 1).map((turn, index) => ({ id: `turn-${index}`, text: turn.user || (turn.attachments ?? []).join("、") })),
    [demo.turns, frame.turn],
  );

  // 根据当前推进到的帧动态统计本会话已产生的产物文件与已召唤的子智能体
  const { visibleOutputs, visibleAgents } = useMemo(() => {
    const visibleItems: RawItem[] = [];
    demo.turns.slice(0, frame.turn + 1).forEach((turn, turnIndex) => {
      const sliceCount = turnIndex === frame.turn ? frame.count : turn.entries.length;
      turn.entries.slice(0, sliceCount).forEach((entry) => {
        visibleItems.push(entry.item);
      });
    });

    const outputsMap = new Map<string, ConversationPanelFile>();
    visibleItems.forEach((item, index) => {
      if (item.kind === "delivery" && item.ok && item.card.type === "file") {
        outputsMap.set(item.card.title, {
          id: `demo-output-${item.card.title}`,
          name: item.card.title,
          path: `对话产物 / ${demo.title} / ${item.card.title}`,
          size: item.card.size ?? item.card.meta ?? "",
          format: item.card.format,
          content: item.card.content,
          source: demo.title,
          status: "new",
        });
      } else if (item.kind === "event" && item.ok && item.id !== frame.runningId) {
        const preview =
          item.preview ??
          ((item.category === "write" || item.category === "edit") && item.detail?.type === "file"
            ? { file: item.detail.path.split("/").pop() || item.detail.path, content: item.detail.content }
            : undefined);
        if (preview && !outputsMap.has(preview.file)) {
          outputsMap.set(preview.file, {
            id: `demo-write-${index}-${preview.file}`,
            name: preview.file,
            path: `对话产物 / ${demo.title} / ${preview.file}`,
            size: `${Math.max(1, Math.ceil(preview.content.length / 128))} KB`,
            content: preview.content,
            source: demo.title,
            status: "modified",
          });
        }
      }
    });

    const hasBioSubAgent = visibleItems.some(
      (item) => item.kind === "event" && item.category === "subagent" && item.name.includes("生信统计审校助手"),
    );

    return {
      visibleOutputs: [...outputsMap.values()],
      visibleAgents: hasBioSubAgent ? [BIO_STATS_SUBAGENT] : [],
    };
  }, [demo.title, demo.turns, frame.count, frame.runningId, frame.turn]);

  const go = useCallback(
    (next: number) => {
      const target = Math.max(0, Math.min(frames.length - 1, next));
      const current = frames[cursor];
      if (target > cursor && current.state === "waiting") {
        const clarify = demo.turns[current.turn].entries
          .slice(0, current.count)
          .map((entry) => entry.item)
          .find((item): item is Extract<RawItem, { kind: "clarify" }> => item.kind === "clarify" && !answers[item.id]);
        if (clarify) setAnswers((value) => ({ ...value, [clarify.id]: clarify.options[0].value }));
      }
      if (target < cursor) {
        const keep = new Set(
          demo.turns
            .flatMap((turn, turnIndex) =>
              turn.entries.slice(0, turnIndex < frames[target].turn ? turn.entries.length : turnIndex === frames[target].turn ? frames[target].count : 0),
            )
            .map((entry) => entry.item.id),
        );
        setAnswers((value) => Object.fromEntries(Object.entries(value).filter(([key]) => keep.has(key) && frames[target].state !== "waiting")));
      }
      setPausedAt(null);
      setCursor(target);
    },
    [answers, cursor, demo.turns, frames],
  );

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target;
      if (target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement) return;
      if (event.key === "ArrowRight") go(cursor + 1);
      if (event.key === "ArrowLeft") go(cursor - 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [cursor, go]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [cursor]);

  return (
    <PersonalConversationShell
      title={session.title}
      defaultOpen
      initialView="workspace"
      outputs={visibleOutputs}
      agents={visibleAgents}
      leadAgentName={detail.overview.name}
      leadAgentStatus={frame.state === "running" ? "正在执行步骤" : "等待后续指令"}
    >
      <div className="flex min-h-0 flex-1 flex-col bg-white">
        <div className="relative min-h-0 flex-1">
          <div ref={scrollRef} className="h-full overflow-y-auto px-5 py-6 lg:px-10">
            <div className="mx-auto flex w-full max-w-4xl flex-col gap-5">
              {demo.turns.slice(0, frame.turn + 1).map((turn, turnIndex) => {
                const isCurrent = turnIndex === frame.turn;
                const last = turn.entries[turn.entries.length - 1]?.item;
                return (
                  <div key={turnIndex} data-turn-id={`turn-${turnIndex}`} className="flex flex-col gap-4">
                    <UserMessageEvent content={turn.user} attachments={turn.attachments} />
                    <ExecutionTurn
                      key={`${turnIndex}-${isCurrent ? "live" : "done"}`}
                      items={itemsFor(turn, isCurrent ? frame.count : turn.entries.length, answers)}
                      runningId={isCurrent ? frame.runningId : null}
                      state={isCurrent ? frame.state : turn.end.state}
                      elapsed={isCurrent ? (pausedAt ?? frame.at) : turn.end.at}
                      ticking={isCurrent && pausedAt === null}
                      onClarifyInteract={() => setPausedAt(frame.at)}
                      onClarifyAnswer={(value) => {
                        const clarify = turn.entries.map((entry) => entry.item).find((item) => item.kind === "clarify" && !answers[item.id]);
                        if (clarify) setAnswers((current) => ({ ...current, [clarify.id]: value }));
                        setPausedAt(null);
                        setCursor((current) => Math.min(frames.length - 1, current + 1));
                      }}
                      onRetry={last?.kind === "interrupt" ? () => go(0) : undefined}
                    />
                  </div>
                );
              })}
            </div>
          </div>
          <ConversationNav scrollRef={scrollRef} turns={navTurns} sessionKey={session.id} />
        </div>

        <div className="shrink-0 px-5 pb-4 lg:px-10">
          <div className="mx-auto w-full max-w-4xl">
            <div className="mb-2 flex items-center gap-3 rounded-[10px] border border-[#ebeef5] bg-[#f5f7fc] px-3 py-1.5 text-[12px] text-[#4a5169]">
              <span className="shrink-0 rounded-[4px] bg-white px-1.5 py-0.5 font-medium text-[#184ff2]">
                演示 {cursor + 1}/{frames.length}
              </span>
              <span className="min-w-0 flex-1 truncate">{frame.note}</span>
              <button type="button" onClick={() => go(0)} className="inline-flex shrink-0 items-center gap-1 rounded px-2 py-1 hover:bg-white" aria-label="从头开始">
                <RotateCcw className="h-3.5 w-3.5" />
                从头
              </button>
              <button type="button" disabled={cursor === 0} onClick={() => go(cursor - 1)} className="inline-flex shrink-0 items-center rounded px-2 py-1 hover:bg-white disabled:opacity-40" aria-label="上一步">
                <ChevronLeft className="h-3.5 w-3.5" />
                上一步
              </button>
              <button
                type="button"
                disabled={cursor === frames.length - 1}
                onClick={() => go(cursor + 1)}
                className={cn("inline-flex shrink-0 items-center rounded-[6px] bg-[#184ff2] px-2.5 py-1 font-medium text-white hover:bg-[#1443cf] disabled:opacity-40")}
                aria-label="下一步"
              >
                下一步
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
            <ComposerWithAgents detail={detail} modelScopeKey={session.id} personalMode value={draft} onChange={setDraft} onSend={() => setDraft("")} />
          </div>
        </div>
      </div>
    </PersonalConversationShell>
  );
}
