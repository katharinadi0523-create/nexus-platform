"use client";

import { Button } from "@arco-design/web-react";
import { PageHeader } from "@/components/agentos/shared/page-header";
import { globalMessage } from "@/components/aiux/patterns/globalMessage";
import { Conversation } from "./conversation";
import { ResultPanel } from "./result-panel";
import { isValidCapabilityName, useFromApi } from "./use-from-api";

/** 从 API 创建：左边和 Agent 说，右边看结果。技能和连接器两个入口共用。 */
export function FromApiPage({ backHref }: { backHref: string }) {
  const flow = useFromApi();
  return (
    <div className="flex h-full min-h-0 flex-col bg-[color:var(--color-bg-2)]">
      <PageHeader
        title="从 API 创建"
        backHref={backHref}
        extra={
          <>
            {flow.doc ? (
              <Button type="secondary" onClick={flow.restart}>
                重新开始
              </Button>
            ) : null}
            <Button
              type="primary"
              disabled={flow.step !== "ready" || !isValidCapabilityName(flow.name)}
              onClick={() => {
                if (flow.save()) globalMessage.ok("保存");
              }}
            >
              保存
            </Button>
          </>
        }
      />
      <div className="flex min-h-0 flex-1 border-t border-[color:var(--yb-border-2)]">
        <section aria-label="对话" className="w-[42%] max-w-[520px] min-w-[380px] shrink-0 border-r border-[color:var(--yb-border-2)]">
          <Conversation flow={flow} />
        </section>
        <section aria-label="结果" className="min-w-0 flex-1">
          <ResultPanel flow={flow} />
        </section>
      </div>
    </div>
  );
}
