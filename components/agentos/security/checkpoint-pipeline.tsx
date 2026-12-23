"use client";

import { Fragment } from "react";
import { Button, Table, Tag } from "@arco-design/web-react";
import { IconArrowRight, IconLaunch, IconLock } from "@arco-design/web-react/icon";
import { SectionCard } from "@/components/agentos/shared/section-card";
import { ListTableStatusDot, STATUS_DOT_COLOR } from "@/components/aiux/components/ListTableStatusDot";
import { LIST_TABLE_NO_DATA_ELEMENT } from "@/components/aiux/patterns/listTableNoDataElement";
import {
  BASIC_CONTROL_URL,
  INPUT_CHECKPOINT_RULES,
  OUTPUT_CHECKPOINT_RULES,
  SECURITY_CHECKPOINTS,
  type BasicControlRule,
  type SecurityCheckpointKey,
} from "@/lib/mock/agentos/security";
import { cn } from "@/lib/utils";

export function CheckpointPipeline({
  active,
  onSelect,
}: {
  active: SecurityCheckpointKey;
  onSelect: (next: SecurityCheckpointKey) => void;
}) {
  return (
    <SectionCard
      title="运行安全检查链路"
      description="按一次运行的执行顺序依次触发检查，点击任意检查点查看或调整对应策略。"
    >
      <div className="flex min-w-0 items-stretch gap-2">
        {SECURITY_CHECKPOINTS.map((checkpoint, index) => {
          const selected = checkpoint.key === active;
          return (
            <Fragment key={checkpoint.key}>
              <button
                type="button"
                aria-pressed={selected}
                onClick={() => onSelect(checkpoint.key)}
                className={cn(
                  "flex min-w-0 flex-1 cursor-pointer flex-col rounded-[4px] border px-4 py-3 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[color:rgb(var(--primary-6))]",
                  selected
                    ? "border-[color:rgb(var(--primary-6))] bg-[color:rgb(var(--primary-1))]"
                    : "border-[color:var(--yb-border-2)] bg-[color:var(--color-bg-2)] hover:border-[color:rgb(var(--primary-4))]"
                )}
              >
                <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
                  <div className="flex items-center gap-2">
                    <span
                      className={cn(
                        "inline-flex size-5 shrink-0 items-center justify-center rounded-full text-[12px] font-semibold tabular-nums",
                        selected
                          ? "bg-[color:rgb(var(--primary-6))] text-white"
                          : "bg-[color:var(--color-fill-3)] text-[color:var(--color-text-2)]"
                      )}
                    >
                      {checkpoint.step}
                    </span>
                    <span className="whitespace-nowrap text-[14px] leading-[22px] font-semibold text-[color:var(--color-text-1)]">
                      {checkpoint.title}
                    </span>
                  </div>
                  <Tag
                    size="small"
                    color={checkpoint.readOnly ? "gray" : "arcoblue"}
                    className="shrink-0"
                  >
                    {checkpoint.sourceLabel}
                  </Tag>
                </div>
                <p className="mt-1.5 text-[12px] leading-[18px] text-[color:var(--color-text-3)]">
                  {checkpoint.summary}
                </p>
              </button>
              {index < SECURITY_CHECKPOINTS.length - 1 ? (
                <div
                  className="flex shrink-0 items-center justify-center px-0.5 text-[color:var(--color-text-4)]"
                  aria-hidden
                >
                  <IconArrowRight style={{ fontSize: 16 }} />
                </div>
              ) : null}
            </Fragment>
          );
        })}
      </div>
    </SectionCard>
  );
}

export function BasicControlReadonlyCard({
  checkpoint,
}: {
  checkpoint: "input" | "output";
}) {
  const isInput = checkpoint === "input";
  const title = isInput ? "用户输入检查（基础管控 · 只读）" : "最终输出检查（基础管控 · 只读）";
  const rules: readonly BasicControlRule[] = isInput
    ? INPUT_CHECKPOINT_RULES
    : OUTPUT_CHECKPOINT_RULES;

  return (
    <SectionCard
      title={title}
      description="该检查点由「基础管控」统一维护，本空间仅展示当前生效的敏感词、个人信息与注入攻击规则。"
      extra={
        <a
          href={BASIC_CONTROL_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="no-underline"
        >
          <Button type="secondary" icon={<IconLaunch />}>
            去基础管控
          </Button>
        </a>
      }
    >
      <div className="mb-4 flex items-center gap-2 rounded-[4px] border border-[color:var(--yb-border-2)] bg-[color:var(--color-fill-1)] px-4 py-2.5 text-[13px] leading-[20px] text-[color:var(--color-text-2)]">
        <IconLock className="shrink-0 text-[color:var(--color-text-3)]" style={{ fontSize: 15 }} />
        <span>
          此处规则为只读展示，如需调整检测敏感度、拦截动作或关联词库，请前往
          <a
            href={BASIC_CONTROL_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="mx-1 text-[color:rgb(var(--primary-6))] no-underline hover:underline"
          >
            基础管控
          </a>
          统一维护。
        </span>
      </div>

      <div className="min-w-0 overflow-x-auto">
        <Table<BasicControlRule>
          className="service-manage-table service-manage-list-table--row48-flex"
          border={false}
          pagination={false}
          rowKey="id"
          noDataElement={LIST_TABLE_NO_DATA_ELEMENT}
          data={[...rules]}
          columns={[
            {
              title: "规则类别",
              dataIndex: "category",
              width: 140,
              render: (category: string) => (
                <span className="font-medium text-[color:var(--color-text-1)]">{category}</span>
              ),
            },
            {
              title: "状态",
              dataIndex: "enabled",
              width: 112,
              render: (enabled: boolean) => (
                <ListTableStatusDot
                  color={enabled ? STATUS_DOT_COLOR.running : STATUS_DOT_COLOR.stopped}
                  label={enabled ? "已启用" : "已停用"}
                />
              ),
            },
            {
              title: "检测等级",
              dataIndex: "level",
              width: 108,
            },
            {
              title: "处置动作",
              dataIndex: "action",
              width: 168,
            },
            {
              title: "规则说明",
              dataIndex: "description",
              render: (description: string) => (
                <span className="text-[14px] leading-[22px] text-[color:var(--color-text-2)]">
                  {description}
                </span>
              ),
            },
          ]}
        />
      </div>
    </SectionCard>
  );
}
