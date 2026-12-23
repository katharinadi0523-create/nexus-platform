"use client";

import { useState } from "react";
import { Radio } from "@arco-design/web-react";
import { KeywordLibraryPanel } from "./keyword-library-panel";
import { ProtectionTaskPanel } from "./protection-task-panel";

type SubView = "protection-task" | "keyword-library";

const SUB_VIEW_OPTIONS: readonly { value: SubView; label: string }[] = [
  { value: "protection-task", label: "防护任务" },
  { value: "keyword-library", label: "安全词库" },
];

export function TasksLexiconTab() {
  const [subView, setSubView] = useState<SubView>("protection-task");

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <div className="flex items-center justify-between gap-3">
        <Radio.Group
          type="button"
          className="yb-radio-button-group"
          value={subView}
          onChange={(next) => setSubView(next as SubView)}
        >
          {SUB_VIEW_OPTIONS.map((item) => (
            <Radio key={item.value} value={item.value}>
              {item.label}
            </Radio>
          ))}
        </Radio.Group>
      </div>

      {subView === "protection-task" ? (
        <ProtectionTaskPanel embedded />
      ) : (
        <KeywordLibraryPanel embedded />
      )}
    </div>
  );
}
