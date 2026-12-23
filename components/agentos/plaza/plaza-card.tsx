"use client";

import type { ReactNode } from "react";
import { Button, Card, Divider, Tag, Tooltip } from "@arco-design/web-react";
import { cn } from "@/lib/utils";

export type PlazaTone = "primary" | "warning" | "success";

export interface PlazaCardTag {
  label: string;
  tone?: PlazaTone;
}

const TONE_CLASS: Record<PlazaTone, string> = {
  primary: "bg-[rgb(var(--primary-1))] text-[rgb(var(--primary-6))]",
  warning: "bg-[#fff9ed] text-[#f18619]",
  success: "bg-[#edfff8] text-[#0cbf92]",
};

/** 三列卡片网格，Agent 广场和连接器广场共用。 */
export function PlazaGrid({ label, children }: { label: string; children: ReactNode }) {
  return (
    <section aria-label={label} className="grid min-w-0 grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
      {children}
    </section>
  );
}

/** 卡片左下角的一项：图标加文字。 */
export function PlazaCardMeta({ icon, title, children }: { icon: ReactNode; title: string; children: ReactNode }) {
  return (
    <span
      title={title}
      className="inline-flex min-w-0 items-center gap-1 text-[12px] leading-[18px] text-[color:var(--color-text-2)] [&_svg]:size-4 [&_svg]:shrink-0"
    >
      {icon}
      <span className="min-w-0 truncate">{children}</span>
    </span>
  );
}

/** 广场卡片。点整张卡片和点按钮效果一样，按钮在悬停或键盘聚焦时出现。 */
export function PlazaCard({
  logo,
  name,
  status,
  publisher,
  updatedAt,
  description,
  tags,
  corner,
  footer,
  actionLabel,
  disabledReason,
  onOpen,
}: {
  logo: ReactNode;
  name: string;
  /** 名称右侧的状态点 */
  status?: ReactNode;
  publisher: string;
  updatedAt?: string;
  description: string;
  tags: PlazaCardTag[];
  /** 右上角的角标 */
  corner?: { label: string; tone: PlazaTone };
  footer?: ReactNode;
  actionLabel: string;
  /** 有值时不能点开，并说明原因 */
  disabledReason?: string;
  onOpen: () => void;
}) {
  const disabled = Boolean(disabledReason);
  const button = (
    <Button
      type="primary"
      disabled={disabled}
      aria-label={`${actionLabel}「${name}」`}
      onClick={(event) => {
        event.stopPropagation();
        onOpen();
      }}
    >
      {actionLabel}
    </Button>
  );

  return (
    <Card
      bordered={false}
      bodyStyle={{ padding: 24 }}
      className={cn(
        "yb-list-card group relative min-w-0 hover:transform-none hover:border-[color:var(--yb-border-2)] hover:shadow-[0_4px_12px_0_#00000014]",
        disabled && "cursor-default"
      )}
      onClick={disabled ? undefined : onOpen}
    >
      {corner ? (
        <span
          className={cn(
            "absolute -top-px -right-px rounded-tr-[12px] rounded-bl-[12px] px-2 py-px text-[14px] leading-[22px]",
            TONE_CLASS[corner.tone]
          )}
        >
          {corner.label}
        </span>
      ) : null}

      <div className="flex min-w-0 items-center gap-3">
        {logo}
        <div className="min-w-0 flex-1">
          <div className="flex h-[26px] min-w-0 items-center gap-2">
            <h3
              title={name}
              className="min-w-0 truncate text-[16px] leading-6 font-medium text-[color:var(--color-text-1)]"
            >
              {name}
            </h3>
            {status ? <span className="shrink-0">{status}</span> : null}
          </div>
          <div className="flex min-w-0 items-center gap-2 text-[14px] leading-[22px] text-[color:var(--color-text-4)]">
            <span title={publisher} className="min-w-0 truncate">
              @{publisher.replace(/^@/, "")}
            </span>
            {updatedAt ? (
              <>
                <Divider type="vertical" style={{ margin: 0, height: 12 }} />
                <span className="shrink-0">{updatedAt.slice(0, 10)} 更新</span>
              </>
            ) : null}
          </div>
        </div>
      </div>

      <p
        title={description}
        className="mt-3 line-clamp-2 h-11 text-[14px] leading-[22px] text-[color:var(--color-text-3)]"
      >
        {description}
      </p>

      <div className="mt-3 flex h-[22px] min-w-0 gap-2 overflow-hidden">
        {tags.map((tag) => (
          <Tag
            key={tag.label}
            className={cn(
              "h-[22px] shrink-0 border-0 px-1 text-[12px] leading-[22px] font-normal",
              tag.tone ? TONE_CLASS[tag.tone] : "bg-[color:var(--color-fill-2)] text-[color:var(--color-text-3)]"
            )}
          >
            {tag.label}
          </Tag>
        ))}
      </div>

      <div className="mt-3 flex h-8 min-w-0 items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">{footer}</div>
        <span className="shrink-0 opacity-0 transition-opacity duration-150 group-focus-within:opacity-100 group-hover:opacity-100 [@media(hover:none)]:opacity-100">
          {disabledReason ? (
            <Tooltip content={disabledReason}>
              <span className="inline-block">{button}</span>
            </Tooltip>
          ) : (
            button
          )}
        </span>
      </div>
    </Card>
  );
}
