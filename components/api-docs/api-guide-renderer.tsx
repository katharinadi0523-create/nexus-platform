"use client";

import { useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  Check,
  Copy,
  ExternalLink,
  Globe,
  Info,
  Lightbulb,
  Search,
} from "lucide-react";
import { toast } from "sonner";
import type { ApiGuideDoc, GuideEndpointSummary } from "@/lib/api-docs/types";
import { ALL_DOC_ITEMS } from "@/lib/api-docs";
import { cn } from "@/lib/utils";

/** 把文案中的 `xxx` 渲染为行内代码 */
export function InlineText({ text }: { text: string }) {
  const parts = text.split(/(`[^`]+`)/g);
  return (
    <>
      {parts.map((part, idx) =>
        part.startsWith("`") && part.endsWith("`") ? (
          <code
            key={idx}
            className="rounded-[3px] bg-[#f2f4f8] px-1 py-[1px] font-mono text-[0.92em] text-[#0f131f]"
          >
            {part.slice(1, -1)}
          </code>
        ) : (
          <span key={idx}>{part}</span>
        )
      )}
    </>
  );
}

function GuideCodeBlock({
  label,
  code,
}: {
  label: string;
  code: string;
}) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      toast.success("已复制代码");
      window.setTimeout(() => setCopied(false), 1200);
    } catch {
      toast.error("复制失败");
    }
  };

  return (
    <div className="overflow-hidden rounded-[8px] border border-[#dfe5f0] bg-white text-[#1e293b]">
      <div className="flex items-center justify-between border-b border-[#e8edf5] bg-[#f5f7fc] px-3.5 py-2 text-[12px]">
        <span className="font-medium text-[#292f42]">{label}</span>
        <button
          type="button"
          onClick={() => void handleCopy()}
          className="inline-flex items-center gap-1 rounded-[4px] border border-[#d9e0ec] bg-white px-2 py-0.5 text-[11px] text-[#475569] transition-colors hover:border-[#184ff2] hover:text-[#184ff2]"
        >
          {copied ? <Check className="size-3 text-[#0a7a4b]" /> : <Copy className="size-3" />}
          <span>{copied ? "已复制" : "复制"}</span>
        </button>
      </div>
      <pre className="overflow-x-auto bg-[#fbfcfe] px-4 py-3 font-mono text-[12px] leading-6 text-[#1e293b]">
        <code>{code}</code>
      </pre>
    </div>
  );
}

function GuideTable({
  headers,
  rows,
  searchable,
  filterColumnIndex,
}: {
  headers: string[];
  rows: string[][];
  searchable?: boolean;
  filterColumnIndex?: number;
}) {
  const [query, setQuery] = useState("");
  const [selectedFilter, setSelectedFilter] = useState<string>("all");

  const filterValues =
    filterColumnIndex !== undefined
      ? Array.from(new Set(rows.map((r) => r[filterColumnIndex])))
      : [];

  const filteredRows = rows.filter((row) => {
    const matchesFilter =
      selectedFilter === "all" ||
      filterColumnIndex === undefined ||
      row[filterColumnIndex] === selectedFilter;
    const matchesQuery =
      !query.trim() ||
      row.some((cell) => cell.toLowerCase().includes(query.trim().toLowerCase()));
    return matchesFilter && matchesQuery;
  });

  return (
    <div className="space-y-3">
      {searchable || filterValues.length > 0 ? (
        <div className="flex flex-wrap items-center justify-between gap-2">
          {filterValues.length > 0 ? (
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setSelectedFilter("all")}
                className={cn(
                  "rounded-full px-2.5 py-0.5 text-[12px] transition-colors",
                  selectedFilter === "all"
                    ? "bg-[#edf5ff] font-medium text-[#184ff2]"
                    : "bg-[#f5f7fc] text-[#4e5969] hover:text-[#0f131f]"
                )}
              >
                全部 ({rows.length})
              </button>
              {filterValues.map((val) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => setSelectedFilter(val)}
                  className={cn(
                    "rounded-full px-2.5 py-0.5 font-mono text-[12px] transition-colors",
                    selectedFilter === val
                      ? "bg-[#edf5ff] font-semibold text-[#184ff2]"
                      : "bg-[#f5f7fc] text-[#4e5969] hover:text-[#0f131f]"
                  )}
                >
                  {val}
                </button>
              ))}
            </div>
          ) : (
            <div />
          )}
          {searchable ? (
            <div className="relative w-56">
              <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-[#646c85]" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="筛选表格内容..."
                className="h-7 w-full rounded-[4px] border border-[#dfe2eb] bg-white pr-2.5 pl-8 text-[12px] text-[#0f131f] outline-none focus:border-[#184ff2]"
              />
            </div>
          ) : null}
        </div>
      ) : null}

      <div className="overflow-x-auto rounded-[8px] border border-[#ebeef5]">
        <table className="w-full border-collapse text-left text-[13px]">
          <thead className="bg-[#fafbfd]">
            <tr className="border-b border-[#ebeef5]">
              {headers.map((header) => (
                <th
                  key={header}
                  className="px-4 py-2.5 font-semibold text-[#0f131f]"
                >
                  {header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[#ebeef5] bg-white">
            {filteredRows.length === 0 ? (
              <tr>
                <td
                  colSpan={headers.length}
                  className="px-4 py-6 text-center text-[#646c85]"
                >
                  没有匹配的记录
                </td>
              </tr>
            ) : (
              filteredRows.map((row, rowIdx) => (
                <tr key={rowIdx} className="hover:bg-[#fafbfd]">
                  {row.map((cell, cellIdx) => (
                    <td
                      key={cellIdx}
                      className={cn(
                        "px-4 py-2.5 align-top leading-6 text-[#292f42]",
                        cellIdx === 0 && "font-mono text-[12px] font-medium text-[#0f131f]"
                      )}
                    >
                      {cell}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function EndpointSummaryCard({ summary }: { summary: GuideEndpointSummary }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(summary.copyValue ?? "");
      setCopied(true);
      toast.success("已复制");
      window.setTimeout(() => setCopied(false), 1200);
    } catch {
      toast.error("复制失败");
    }
  };

  return (
    <div className="overflow-hidden rounded-[8px] border border-[#dfe5f0] bg-white">
      <div className="flex items-center justify-between border-b border-[#e8edf5] bg-[#f5f7fc] px-3.5 py-2 text-[12px]">
        <span className="inline-flex items-center gap-1.5 font-medium text-[#292f42]">
          <Globe className="size-3.5 text-[#184ff2]" />
          <span>调用地址</span>
        </span>
        {summary.copyValue ? (
        <button
          type="button"
          onClick={() => void handleCopy()}
          className="inline-flex items-center gap-1 rounded-[4px] border border-[#d9e0ec] bg-white px-2 py-0.5 text-[11px] text-[#475569] transition-colors hover:border-[#184ff2] hover:text-[#184ff2]"
        >
          {copied ? <Check className="size-3 text-[#0a7a4b]" /> : <Copy className="size-3" />}
          <span>{copied ? "已复制" : "复制"}</span>
        </button>
        ) : null}
      </div>
      <div className="border-b border-[#ebeef5] bg-[#fbfcfe] px-4 py-2.5 font-mono text-[12px] font-medium text-[#0f131f]">
        {summary.formula}
      </div>
      <div className="divide-y divide-[#ebeef5]">
        {summary.items.map((item) => (
          <div
            key={item.label}
            className="flex flex-col gap-1 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4"
          >
            <div className="min-w-0">
              <div className="text-[12.5px] font-semibold text-[#0f131f]">{item.label}</div>
              <div className="mt-0.5 text-[12px] text-[#646c85]">{item.note}</div>
            </div>
            <code className="shrink-0 rounded-[4px] border border-[#e5e8f0] bg-[#fafbfd] px-2.5 py-1 font-mono text-[11.5px] text-[#184ff2]">
              {item.value}
            </code>
          </div>
        ))}
      </div>
    </div>
  );
}

export function ApiGuideRenderer({
  guide,
  onSelectDoc,
}: {
  guide: ApiGuideDoc;
  onSelectDoc?: (docId: string) => void;
}) {
  return (
    <article className="mx-auto max-w-[920px] space-y-8 pb-10">
      <header className="space-y-3 border-b border-[#ebeef5] pb-6">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-[4px] bg-[#edf5ff] px-2 py-0.5 text-[12px] font-medium text-[#184ff2]">
            {guide.groupTitle}
          </span>
          {guide.badge ? (
            <span className="rounded-[4px] border border-[#dfe2eb] bg-[#fafbfd] px-2 py-0.5 text-[12px] text-[#4e5969]">
              {guide.badge}
            </span>
          ) : null}
        </div>
        <h1 className="text-[28px] font-semibold tracking-tight text-[#0f131f]">
          {guide.title}
        </h1>
        <p className="text-[15px] leading-[24px] text-[#4e5969]">{guide.summary}</p>
      </header>

      <div className="space-y-10">
        {guide.sections.map((section) => (
          <section
            key={section.id}
            id={`guide-${section.id}`}
            data-doc-section={section.id}
            className={cn("scroll-mt-[72px] space-y-4", section.level === 3 && "-mt-4")}
          >
            {section.level === 3 ? (
              <h3 className="text-[15px] font-semibold text-[#0f131f]">{section.title}</h3>
            ) : (
              <h2 className="text-[20px] font-semibold text-[#0f131f]">{section.title}</h2>
            )}

            {section.paragraphs?.map((p, idx) => (
              <p key={idx} className="text-[14px] leading-[24px] text-[#292f42]">
                <InlineText text={p} />
              </p>
            ))}

            {section.callout ? (
              <div
                className={cn(
                  "flex items-start gap-3 rounded-[8px] border p-4 text-[13px] leading-[22px]",
                  section.callout.tone === "warning"
                    ? "border-amber-200 bg-amber-50/70 text-amber-950"
                    : section.callout.tone === "tip"
                      ? "border-emerald-200 bg-emerald-50/70 text-emerald-950"
                      : "border-[#d4e2fc] bg-[#f4f8ff] text-[#1e3a8a]"
                )}
              >
                {section.callout.tone === "warning" ? (
                  <AlertTriangle className="mt-0.5 size-4 shrink-0 text-amber-600" />
                ) : section.callout.tone === "tip" ? (
                  <Lightbulb className="mt-0.5 size-4 shrink-0 text-emerald-600" />
                ) : (
                  <Info className="mt-0.5 size-4 shrink-0 text-[#184ff2]" />
                )}
                <div>
                  <div className="font-semibold">{section.callout.title}</div>
                  <div className="mt-0.5 opacity-90">
                    <InlineText text={section.callout.content} />
                  </div>
                </div>
              </div>
            ) : null}

            {section.bullets ? (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {section.bullets.map((bullet) => (
                  <div
                    key={bullet.title}
                    className="rounded-[8px] border border-[#ebeef5] bg-[#fafbfd] p-4"
                  >
                    <div className="text-[13px] font-semibold text-[#0f131f]">
                      {bullet.title}
                    </div>
                    <p className="mt-1.5 text-[12.5px] leading-[20px] text-[#4e5969]">
                      <InlineText text={bullet.detail} />
                    </p>
                  </div>
                ))}
              </div>
            ) : null}

            {section.flowSteps ? (
              <div className="grid gap-3.5 md:grid-cols-2">
                {section.flowSteps.map((item) => (
                  <div
                    key={item.step}
                    className="flex flex-col justify-between rounded-[8px] border border-[#dfe5f0] bg-[#fafbfd] p-4 transition-colors hover:border-[#c3d3f7]"
                  >
                    <div>
                      <div className="flex items-center gap-2.5">
                        <span className="inline-flex size-6 shrink-0 items-center justify-center rounded-full bg-[#edf5ff] font-mono text-[12px] font-semibold text-[#184ff2]">
                          {item.step}
                        </span>
                        <h3 className="text-[14px] font-semibold text-[#0f131f]">
                          {item.title}
                        </h3>
                      </div>
                      <p className="mt-2 text-[12.5px] leading-[20px] text-[#4e5969]">
                        <InlineText text={item.description} />
                      </p>
                    </div>

                    {item.action ? (
                      <div className="mt-3 pt-2 border-t border-[#ebeef5]">
                        {item.action.href ? (
                          <a
                            href={item.action.href}
                            target={item.action.external ? "_blank" : undefined}
                            rel={item.action.external ? "noopener noreferrer" : undefined}
                            className="inline-flex items-center gap-1 text-[12.5px] font-medium text-[#184ff2] hover:underline"
                          >
                            <span>{item.action.label}</span>
                            <ExternalLink className="size-3.5" />
                          </a>
                        ) : item.action.docId ? (
                          <button
                            type="button"
                            onClick={() => onSelectDoc?.(item.action!.docId!)}
                            className="inline-flex items-center gap-1 text-[12.5px] font-medium text-[#184ff2] hover:underline"
                          >
                            <span>{item.action.label}</span>
                            <ArrowRight className="size-3.5" />
                          </button>
                        ) : null}
                      </div>
                    ) : null}
                  </div>
                ))}
              </div>
            ) : null}

            {section.endpointSummary ? (
              <EndpointSummaryCard summary={section.endpointSummary} />
            ) : null}

            {section.table ? <GuideTable {...section.table} /> : null}

            {section.codeBlocks ? (
              <div className="space-y-3">
                {section.codeBlocks.map((block) => (
                  <GuideCodeBlock
                    key={block.label}
                    label={block.label}
                    code={block.code}
                  />
                ))}
              </div>
            ) : null}

            {section.afterCode ? (
              <div className="space-y-1.5 border-l-2 border-[#d4e2fc] pl-3.5">
                {section.afterCode.map((line, idx) => (
                  <p key={idx} className="text-[13.5px] leading-[23px] text-[#292f42]">
                    <InlineText text={line} />
                  </p>
                ))}
              </div>
            ) : null}
          </section>
        ))}
      </div>

      {guide.nextSteps?.length ? (
        <section className="space-y-3 border-t border-[#ebeef5] pt-8">
          <h2 className="text-[18px] font-semibold text-[#0f131f]">下一步</h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {guide.nextSteps
              .filter((step) => ALL_DOC_ITEMS[step.docId.split("#")[0]])
              .map((step) => (
                <button
                  key={step.docId}
                  type="button"
                  onClick={() => onSelectDoc?.(step.docId)}
                  className="group flex flex-col items-start rounded-[8px] border border-[#ebeef5] bg-white p-4 text-left transition-colors hover:border-[#184ff2] hover:bg-[#fafbfd]"
                >
                  <span className="inline-flex items-center gap-1 text-[14px] font-semibold text-[#0f131f] group-hover:text-[#184ff2]">
                    {step.title}
                    <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" />
                  </span>
                  <span className="mt-1 text-[12.5px] leading-[20px] text-[#646c85]">
                    {step.description}
                  </span>
                </button>
              ))}
          </div>
        </section>
      ) : null}
    </article>
  );
}
