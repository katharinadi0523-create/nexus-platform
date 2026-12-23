"use client";

import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { cn } from "@/lib/utils";

const MIN_SIDE = 320;
const MIN_MAIN = 480;
const HANDLE = 9;
const KEY_STEP = 24;

/** 左右两栏，中间的线可以拖。双击回到默认宽度，聚焦后也能用左右方向键调。 */
export function SplitPane({ children, side, sideLabel, defaultWidth, full }: { children: ReactNode; side: ReactNode; sideLabel: string; defaultWidth: number; /** 右侧占满整页 */ full?: boolean }) {
  const boxRef = useRef<HTMLDivElement>(null);
  const [boxWidth, setBoxWidth] = useState(0);
  const [wanted, setWanted] = useState(defaultWidth);
  const [dragging, setDragging] = useState(false);
  const max = boxWidth ? Math.max(MIN_SIDE, boxWidth - MIN_MAIN - HANDLE) : defaultWidth;
  const clamp = (value: number) => Math.round(Math.min(Math.max(value, MIN_SIDE), max));
  const width = clamp(wanted);

  useEffect(() => {
    const box = boxRef.current;
    if (!box) return;
    const observer = new ResizeObserver(([entry]) => setBoxWidth(entry.contentRect.width));
    observer.observe(box);
    return () => observer.disconnect();
  }, []);

  const onKeyDown = (event: KeyboardEvent) => {
    const next = { ArrowLeft: width + KEY_STEP, ArrowRight: width - KEY_STEP, Home: max, End: MIN_SIDE }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    setWanted(clamp(next));
  };

  return (
    <div ref={boxRef} className="flex min-h-0 min-w-0 flex-1">
      <div className={cn("min-w-0 flex-1", side && full && "hidden")}>{children}</div>
      {side && !full ? (
        <div
          role="separator"
          aria-orientation="vertical"
          aria-label={`调整${sideLabel}的宽度`}
          aria-valuenow={width}
          aria-valuemin={MIN_SIDE}
          aria-valuemax={max}
          tabIndex={0}
          title="拖动调整宽度，双击还原"
          className="group flex shrink-0 cursor-col-resize touch-none justify-center bg-white outline-none select-none"
          style={{ width: HANDLE }}
          onPointerDown={(event) => {
            if (event.button !== 0) return;
            event.currentTarget.setPointerCapture(event.pointerId);
            setDragging(true);
          }}
          onPointerMove={(event) => {
            const box = boxRef.current;
            if (dragging && box) setWanted(clamp(box.getBoundingClientRect().right - event.clientX - HANDLE / 2));
          }}
          onLostPointerCapture={() => setDragging(false)}
          onDoubleClick={() => setWanted(defaultWidth)}
          onKeyDown={onKeyDown}
        >
          <span className={cn("transition-colors group-hover:w-[3px] group-hover:bg-[#184ff2] group-focus-visible:w-[3px] group-focus-visible:bg-[#184ff2]", dragging ? "w-[3px] bg-[#184ff2]" : "w-px bg-[#dfe2eb]")} />
        </div>
      ) : null}
      {side ? (
        <aside aria-label={sideLabel} className={cn("h-full bg-white", full ? "min-w-0 flex-1" : "shrink-0")} style={full ? undefined : { width }}>
          {side}
        </aside>
      ) : null}
    </div>
  );
}
