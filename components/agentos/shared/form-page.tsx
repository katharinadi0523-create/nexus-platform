"use client";

import type { ReactNode } from "react";
import { Button } from "@arco-design/web-react";
import { PageHeader } from "@/components/agentos/shared/page-header";
import {
  FORM_PAGE_FOOTER_ACTION_BAR_HEIGHT_PX,
  FORM_PAGE_FOOTER_ACTIONS_CLASS,
  FORM_PAGE_FOOTER_BAR_CLASS,
  FORM_PAGE_FOOTER_BUTTON_STYLE,
} from "@/components/aiux/patterns/formPageLayout";

/** 全页表单的壳：页头带返回，底栏固定在面板底部。 */
export function FormPage({
  title,
  backHref,
  okText,
  okDisabled,
  maxWidth = 640,
  onOk,
  onCancel,
  children,
}: {
  title: string;
  backHref: string;
  okText: string;
  okDisabled?: boolean;
  /** 内容宽度。表单控件最宽 640，有多列卡片时放宽 */
  maxWidth?: number;
  onOk: () => void;
  onCancel: () => void;
  children: ReactNode;
}) {
  return (
    <div className="flex h-full min-h-0 flex-col bg-[color:var(--color-bg-2)]">
      <PageHeader title={title} backHref={backHref} />
      <div className="min-h-0 flex-1 overflow-auto p-6">
        <div style={{ maxWidth }}>{children}</div>
      </div>
      <div className={FORM_PAGE_FOOTER_BAR_CLASS}>
        <div className={FORM_PAGE_FOOTER_ACTIONS_CLASS} style={{ height: FORM_PAGE_FOOTER_ACTION_BAR_HEIGHT_PX }}>
          <Button type="primary" style={FORM_PAGE_FOOTER_BUTTON_STYLE} disabled={okDisabled} onClick={onOk}>
            {okText}
          </Button>
          <Button type="secondary" style={FORM_PAGE_FOOTER_BUTTON_STYLE} onClick={onCancel}>
            取消
          </Button>
        </div>
      </div>
    </div>
  );
}

export function FormSection({ title, description, children }: { title: string; description?: string; children: ReactNode }) {
  return (
    <section className="mb-8 last:mb-0">
      <h2 className="text-[16px] leading-6 font-semibold text-[color:var(--color-text-1)]">{title}</h2>
      {description ? <p className="mt-1 text-[14px] leading-[22px] text-[color:var(--color-text-3)]">{description}</p> : null}
      <div className="mt-4">{children}</div>
    </section>
  );
}
