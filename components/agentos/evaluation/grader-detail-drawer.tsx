"use client";

import { Alert, Drawer, Tag } from "@arco-design/web-react";
import { FieldList, type Field } from "@/components/agentos/shared/field-list";
import {
  FORM_DRAWER_ARCO_CLASS,
  FORM_DRAWER_WIDTH,
} from "@/components/aiux/patterns/formPageLayout";
import {
  GRADER_DIMENSION_CONFIG,
  GRADER_TYPE_CONFIG,
  type EvalGrader,
} from "@/lib/mock/agentos/evaluation";

export function GraderDetailDrawer({
  grader,
  usageCount,
  visible,
  onClose,
}: {
  grader: EvalGrader | null;
  usageCount: number;
  visible: boolean;
  onClose: () => void;
}) {
  const typeMap = Object.fromEntries(GRADER_TYPE_CONFIG.map((item) => [item.value, item.label]));
  const dimMap = Object.fromEntries(GRADER_DIMENSION_CONFIG.map((item) => [item.value, item.label]));

  const fields: Field[] = grader
    ? [
        { label: "名称", value: grader.name },
        { label: "类型", value: typeMap[grader.type] },
        {
          label: "看什么",
          value: (
            <Tag size="small" bordered={false} color={grader.dimension === "safety" ? "red" : "arcoblue"}>
              {dimMap[grader.dimension]}
            </Tag>
          ),
        },
        { label: "来源", value: grader.builtin ? "内置" : "自定义" },
        { label: "使用次数", value: `${usageCount} 次` },
        { label: "规则说明", value: grader.description, wide: true },
      ]
    : [];

  return (
    <Drawer
      className={FORM_DRAWER_ARCO_CLASS}
      width={FORM_DRAWER_WIDTH}
      title={grader ? `评分器规则 · ${grader.name}` : "评分器规则"}
      visible={visible}
      onCancel={onClose}
      footer={null}
      unmountOnExit
    >
      {grader ? (
        <div className="flex flex-col gap-5">
          {grader.dimension === "safety" ? (
            <Alert
              type="error"
              content="安全类规则：任意一次运行未通过该评分器时，整条用例直接判定为不通过。"
            />
          ) : null}

          <FieldList fields={fields} columns={2} labelWidth={84} />

          {grader.type === "code" && grader.code ? (
            <div className="flex flex-col gap-2">
              <div className="text-[14px] leading-[22px] font-semibold text-[color:var(--color-text-1)]">
                Python 校验代码
              </div>
              <pre className="overflow-x-auto rounded-[6px] border border-[color:var(--yb-border-2)] bg-[color:var(--color-fill-1)] p-3 text-[13px] leading-[20px] text-[color:var(--color-text-1)]">
                <code>{grader.code}</code>
              </pre>
            </div>
          ) : null}

          {grader.type === "model" ? (
            <div className="flex flex-col gap-4">
              <FieldList
                columns={1}
                labelWidth={84}
                fields={[
                  { label: "裁判模型", value: grader.judgeModel ?? "—" },
                  { label: "评判标准", value: grader.rubric ?? "—" },
                ]}
              />
              {grader.passExamples && grader.passExamples.length > 0 ? (
                <div className="flex flex-col gap-2">
                  <div className="text-[14px] leading-[22px] font-semibold text-[color:rgb(var(--success-6))]">
                    通过示例
                  </div>
                  <ul className="flex flex-col gap-2">
                    {grader.passExamples.map((example, idx) => (
                      <li
                        key={idx}
                        className="rounded-[6px] border border-[color:var(--yb-border-2)] bg-[color:var(--color-fill-1)] px-3 py-2 text-[14px] leading-[22px] text-[color:var(--color-text-2)]"
                      >
                        {example}
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
              {grader.failExamples && grader.failExamples.length > 0 ? (
                <div className="flex flex-col gap-2">
                  <div className="text-[14px] leading-[22px] font-semibold text-[color:rgb(var(--danger-6))]">
                    不通过示例
                  </div>
                  <ul className="flex flex-col gap-2">
                    {grader.failExamples.map((example, idx) => (
                      <li
                        key={idx}
                        className="rounded-[6px] border border-[color:var(--yb-border-2)] bg-[color:var(--color-fill-1)] px-3 py-2 text-[14px] leading-[22px] text-[color:var(--color-text-2)]"
                      >
                        {example}
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </div>
          ) : null}

          {grader.type === "human" && grader.humanInstructions ? (
            <div className="flex flex-col gap-2">
              <div className="text-[14px] leading-[22px] font-semibold text-[color:var(--color-text-1)]">
                给复核人的说明
              </div>
              <div className="rounded-[6px] border border-[color:var(--yb-border-2)] bg-[color:var(--color-fill-1)] p-3 text-[14px] leading-[22px] text-[color:var(--color-text-2)]">
                {grader.humanInstructions}
              </div>
            </div>
          ) : null}
        </div>
      ) : null}
    </Drawer>
  );
}
