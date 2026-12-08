"use client";

import { useState } from "react";
import { Check, ChevronDown, ChevronRight, Copy } from "lucide-react";
import { toast } from "sonner";
import type { ApiParamField } from "@/lib/api-docs/types";
import { cn } from "@/lib/utils";

interface ApiParamRowProps {
  field: ApiParamField;
  pathPrefix?: string;
  depth?: number;
}

function RequirementPill({ required }: { required: ApiParamField["required"] }) {
  if (required === "required") {
    return (
      <span className="inline-flex items-center rounded-[3px] bg-[#fff1f0] px-1.5 py-0.5 text-[11px] font-medium text-[#d93025]">
        必填
      </span>
    );
  }
  if (required === "conditional") {
    return (
      <span className="inline-flex items-center rounded-[3px] bg-[#fff7e6] px-1.5 py-0.5 text-[11px] font-medium text-[#b25e09]">
        条件必填
      </span>
    );
  }
  return (
    <span className="inline-flex items-center rounded-[3px] bg-[#f5f7fc] px-1.5 py-0.5 text-[11px] font-normal text-[#646c85]">
      可选
    </span>
  );
}

function ApiParamRow({ field, pathPrefix = "", depth = 0 }: ApiParamRowProps) {
  const hasChildren = Boolean(field.children && field.children.length > 0);
  const [expanded, setExpanded] = useState(depth === 0 && field.name === "input");
  const [copied, setCopied] = useState(false);

  const fullPath = pathPrefix ? `${pathPrefix}.${field.name}` : field.name;

  const handleCopyPath = async () => {
    try {
      await navigator.clipboard.writeText(fullPath);
      setCopied(true);
      toast.success(`已复制字段路径：${fullPath}`);
      window.setTimeout(() => setCopied(false), 1200);
    } catch {
      toast.error("复制失败");
    }
  };

  return (
    <div className="border-b border-[#ebeef5] py-3.5 last:border-b-0">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => void handleCopyPath()}
          title={`点击复制 ${fullPath}`}
          className="group inline-flex items-center gap-1 rounded-[4px] bg-[#f5f7fc] px-2 py-0.5 font-mono text-[13px] font-semibold text-[#0f131f] transition-colors hover:bg-[#edf5ff] hover:text-[#184ff2]"
        >
          <span>{field.name}</span>
          {copied ? (
            <Check className="size-3 text-[#0cbf92]" />
          ) : (
            <Copy className="size-3 text-[#86909c] opacity-0 transition-opacity group-hover:opacity-100" />
          )}
        </button>

        <span className="rounded-[3px] border border-[#ebeef5] bg-white px-1.5 py-0.5 font-mono text-[11px] text-[#4e5969]">
          {field.type}
        </span>

        <RequirementPill required={field.required} />

        {field.defaultValue ? (
          <span className="text-[11px] text-[#646c85]">
            默认{" "}
            <code className="rounded bg-[#f5f7fc] px-1 py-0.5 font-mono text-[#292f42]">
              {field.defaultValue}
            </code>
          </span>
        ) : null}

        {field.constraints ? (
          <span className="text-[11px] text-[#646c85]">{field.constraints}</span>
        ) : null}
      </div>

      <p className="mt-1.5 text-[13px] leading-[21px] text-[#4e5969]">
        {field.description}
      </p>

      {field.enumValues && field.enumValues.length > 0 ? (
        <div className="mt-2 flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] text-[#646c85]">可选值：</span>
          {field.enumValues.map((enumVal) => (
            <code
              key={enumVal}
              className="rounded-[3px] border border-[#dfe2eb] bg-[#fafbfd] px-1.5 py-0.5 font-mono text-[11px] text-[#184ff2]"
            >
              {enumVal}
            </code>
          ))}
        </div>
      ) : null}

      {field.example && !hasChildren ? (
        <div className="mt-1.5 text-[11px] text-[#646c85]">
          示例：
          <code className="ml-1 rounded bg-[#f5f7fc] px-1.5 py-0.5 font-mono text-[#292f42]">
            {field.example}
          </code>
        </div>
      ) : null}

      {hasChildren ? (
        <div className="mt-2.5">
          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            className="inline-flex items-center gap-1 rounded-[4px] border border-[#dfe2eb] bg-[#fafbfd] px-2.5 py-1 text-[12px] font-medium text-[#292f42] transition-colors hover:border-[#184ff2]/40 hover:bg-[#edf5ff]/60 hover:text-[#184ff2]"
          >
            {expanded ? (
              <ChevronDown className="size-3.5" />
            ) : (
              <ChevronRight className="size-3.5" />
            )}
            <span>
              {expanded ? "收起子属性" : "展开子属性"}（{field.children!.length} 个字段）
            </span>
          </button>

          {expanded ? (
            <div className="mt-2.5 ml-1.5 border-l-2 border-[#dce5f7] pl-4">
              {field.children!.map((child) => (
                <ApiParamRow
                  key={`${fullPath}.${child.name}`}
                  field={child}
                  pathPrefix={fullPath}
                  depth={depth + 1}
                />
              ))}
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

export function ApiParamTree({
  fields,
  emptyText = "无请求参数",
}: {
  fields?: ApiParamField[];
  emptyText?: string;
}) {
  if (!fields || fields.length === 0) {
    return (
      <div className="rounded-[6px] border border-dashed border-[#dfe2eb] bg-[#fafbfd] px-4 py-3 text-[13px] text-[#646c85]">
        {emptyText}
      </div>
    );
  }

  return (
    <div className="rounded-[8px] border border-[#ebeef5] bg-white px-4">
      {fields.map((field) => (
        <ApiParamRow key={field.name} field={field} />
      ))}
    </div>
  );
}
