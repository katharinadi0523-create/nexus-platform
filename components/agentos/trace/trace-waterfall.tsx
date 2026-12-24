"use client";

import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { Button, Tooltip } from "@arco-design/web-react";
import { IconCaretDown, IconCaretRight } from "@arco-design/web-react/icon";
import type { TraceStep } from "@/lib/mock/agentos/traces";
import { axisUnit, formatDurationMs } from "./format";
import { TRACE_STEP_KIND_MAP } from "./step-kinds";

interface VisibleRow {
  step: TraceStep;
  depth: number;
}

function collectVisible(steps: TraceStep[], expanded: Set<string>, depth: number, rows: VisibleRow[]) {
  for (const step of steps) {
    rows.push({ step, depth });
    if (step.children.length > 0 && expanded.has(step.id)) {
      collectVisible(step.children, expanded, depth + 1, rows);
    }
  }
}

function allIds(steps: TraceStep[]): string[] {
  return steps.flatMap((step) => [step.id, ...allIds(step.children)]);
}

export function TraceWaterfall({
  steps,
  durationMs,
  selectedId,
  onSelect,
}: {
  steps: TraceStep[];
  durationMs: number;
  selectedId: string;
  onSelect: (id: string) => void;
}) {
  const [expanded, setExpanded] = useState(() => new Set(allIds(steps)));
  const selectedRef = useRef<HTMLDivElement | null>(null);
  const rows = useMemo(() => {
    const next: VisibleRow[] = [];
    collectVisible(steps, expanded, 0, next);
    return next;
  }, [steps, expanded]);
  const total = Math.max(durationMs, 1);
  const unit = axisUnit(total);
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((ratio) => ({
    ratio,
    label: formatDurationMs(Math.round(total * ratio), unit),
  }));

  useEffect(() => {
    selectedRef.current?.scrollIntoView({ block: "nearest" });
  }, [selectedId]);

  const toggle = (id: string) => {
    setExpanded((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const index = rows.findIndex((row) => row.step.id === selectedId);
    if (event.key === "ArrowDown") {
      event.preventDefault();
      const next = rows[Math.min(rows.length - 1, index + 1)];
      if (next) onSelect(next.step.id);
    }
    if (event.key === "ArrowUp") {
      event.preventDefault();
      const next = rows[Math.max(0, index - 1)];
      if (next) onSelect(next.step.id);
    }
    if (event.key === "ArrowRight") {
      const current = rows[index]?.step;
      if (current?.children.length) {
        event.preventDefault();
        setExpanded((set) => new Set(set).add(current.id));
      }
    }
    if (event.key === "ArrowLeft") {
      const current = rows[index]?.step;
      if (current?.children.length) {
        event.preventDefault();
        setExpanded((set) => {
          const next = new Set(set);
          next.delete(current.id);
          return next;
        });
      }
    }
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      if (rows[index]) onSelect(rows[index].step.id);
    }
  };

  return (
    <div className="min-w-0">
      <div className="mb-2 grid grid-cols-[minmax(200px,34%)_72px_minmax(0,1fr)] gap-3 text-[12px] leading-[18px] text-[color:var(--color-text-3)]">
        <span>调用步骤</span>
        <span>耗时</span>
        <div className="relative h-5">
          {ticks.map((tick) => (
            <span
              key={tick.ratio}
              className={`absolute top-0 whitespace-nowrap ${
                tick.ratio === 0 ? "left-0" : tick.ratio === 1 ? "right-0" : "-translate-x-1/2"
              } ${tick.ratio === 0.25 || tick.ratio === 0.75 ? "hidden min-[1440px]:inline" : ""}`}
              style={tick.ratio === 0 || tick.ratio === 1 ? undefined : { left: `${tick.ratio * 100}%` }}
            >
              {tick.label}
            </span>
          ))}
        </div>
      </div>
      <div
        role="tree"
        tabIndex={0}
        aria-label="调用步骤"
        className="min-w-0 rounded-[4px] outline-none focus-visible:ring-2 focus-visible:ring-[rgb(var(--primary-6))]"
        onKeyDown={onKeyDown}
      >
        {rows.map(({ step, depth }) => {
          const meta = TRACE_STEP_KIND_MAP[step.kind];
          const selected = step.id === selectedId;
          const failed = step.status === "failed";
          const left = (step.startOffsetMs / total) * 100;
          const width = Math.max((step.durationMs / total) * 100, 0.8);
          return (
            <div
              key={step.id}
              ref={selected ? selectedRef : undefined}
              role="treeitem"
              aria-level={depth + 1}
              aria-selected={selected}
              aria-expanded={step.children.length > 0 ? expanded.has(step.id) : undefined}
              className={`grid min-w-0 cursor-pointer grid-cols-[minmax(200px,34%)_72px_minmax(0,1fr)] items-center gap-3 rounded-[4px] px-1 py-1 ${
                selected ? "bg-[color:var(--color-fill-2)]" : ""
              }`}
              onClick={() => onSelect(step.id)}
            >
              <div className="flex min-w-0 items-center gap-1" style={{ paddingLeft: depth * 16 }}>
                {step.children.length > 0 ? (
                  <Button
                    type="text"
                    size="mini"
                    icon={expanded.has(step.id) ? <IconCaretDown /> : <IconCaretRight />}
                    aria-label={expanded.has(step.id) ? `收起${step.name}` : `展开${step.name}`}
                    onClick={(event) => {
                      event.stopPropagation();
                      toggle(step.id);
                    }}
                  />
                ) : (
                  <span className="inline-block w-6 shrink-0" />
                )}
                <Tooltip content={meta.label}>
                  <span className="inline-flex h-4 w-4 shrink-0 items-center justify-center" aria-label={meta.label}>
                    <meta.Icon style={{ color: failed ? "rgb(var(--danger-6))" : meta.color, fontSize: 16, width: 16, height: 16 }} />
                  </span>
                </Tooltip>
                <span
                  className={`min-w-0 truncate text-[13px] leading-[20px] ${
                    failed ? "text-[color:rgb(var(--danger-6))]" : "text-[color:var(--color-text-1)]"
                  }`}
                  title={step.name}
                >
                  {step.name}
                </span>
              </div>
              <span className="shrink-0 text-[12px] tabular-nums text-[color:var(--color-text-3)]">
                {formatDurationMs(step.durationMs, unit)}
              </span>
              <div className="relative h-5 min-w-0 rounded-[2px] bg-[color:var(--color-fill-2)]">
                <span
                  className="absolute top-1 h-3 rounded-[2px]"
                  style={{
                    left: `${left}%`,
                    width: `${width}%`,
                    backgroundColor: failed ? "rgb(var(--danger-6))" : meta.color,
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
