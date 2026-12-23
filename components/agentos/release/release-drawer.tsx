"use client";

import { useMemo } from "react";
import Link from "next/link";
import { Alert, Form, Input, Radio, Select } from "@arco-design/web-react";
import { useEvaluationState } from "@/components/agentos/evaluation/store";
import { FormDrawer } from "@/components/agentos/shared/form-drawer";
import { FORM_FIELD_EXTRA_CLASS } from "@/components/aiux/patterns/formPageLayout";
import { globalMessage } from "@/components/aiux/patterns/globalMessage";
import { DEFAULT_TARGET, submitRelease, useReleaseState, type AgentRelease } from "@/lib/agentos/release-store";
import { VERSION_STATUS_LABEL } from "@/lib/mock/agentos/releases";
import { formToTarget, TargetFields, targetToForm, type TargetFormValues } from "./target-fields";
import { publishableVersions } from "./release-status";
import { findEvaluation } from "./version-evaluation";

export const CANARY_PERCENTS = [5, 10, 20, 50];

interface ReleaseFormValues extends TargetFormValues {
  version: string;
  mode: "full" | "canary";
  canaryPercent: number;
  reason: string;
}

/** 提交发布：选版本、渠道、范围和上线方式，通过审批后自动上线。 */
export function ReleaseDrawer({
  release,
  version,
  visible,
  onClose,
}: {
  release: AgentRelease;
  /** 打开时选中的版本，不传就选最新的可发布版本 */
  version?: string;
  visible: boolean;
  onClose: () => void;
}) {
  const [form] = Form.useForm<ReleaseFormValues>();
  const evaluations = useEvaluationState();
  const { flows } = useReleaseState();
  const { agent, online, target } = release;

  const candidates = useMemo(() => publishableVersions(release), [release]);
  const initialValues: ReleaseFormValues = {
    version: version ?? candidates[0]?.version,
    ...targetToForm(target ?? DEFAULT_TARGET),
    mode: online ? "canary" : "full",
    canaryPercent: 10,
    reason: "",
  };

  const selected = Form.useWatch("version", form) ?? initialValues.version;
  const mode = Form.useWatch("mode", form) ?? initialValues.mode;
  const evaluation = findEvaluation(evaluations, agent.id, selected);
  const steps = flows.release.enabled ? flows.release.steps.map((step) => step.name) : [];

  return (
    <FormDrawer<ReleaseFormValues>
      title={`发布 ${agent.name}`}
      visible={visible}
      form={form}
      initialValues={initialValues}
      okText={steps.length > 0 ? "提交审批" : "发布"}
      onClose={onClose}
      onSubmit={(values) => {
        submitRelease(release, {
          version: values.version,
          target: formToTarget(values),
          canaryPercent: values.mode === "canary" ? values.canaryPercent : undefined,
          reason: values.reason.trim(),
          evaluation: findEvaluation(evaluations, agent.id, values.version).label,
        });
        globalMessage.ok(steps.length > 0 ? "提交" : "发布");
      }}
    >
      <Form.Item
        label="版本"
        field="version"
        rules={[
          { required: true, message: "请选择版本" },
          {
            validator: (value, callback) => {
              if (value && findEvaluation(evaluations, agent.id, value).blocked) callback("这个版本评测未达标，不能发布");
              else callback();
            },
          },
        ]}
      >
        <Select placeholder="请选择版本">
          {candidates.map((item) => (
            <Select.Option key={item.id} value={item.version}>
              {item.version}
              <span className="ml-2 text-[12px] text-[color:var(--color-text-3)]">
                {VERSION_STATUS_LABEL[item.status]}，{item.note}
              </span>
            </Select.Option>
          ))}
        </Select>
      </Form.Item>
      {selected ? (
        <Alert
          className="mb-5"
          type={evaluation.blocked ? "error" : evaluation.label.startsWith("通过率") ? "success" : "warning"}
          content={
            <>
              {evaluation.blocked
                ? `${selected} ${evaluation.label}。评测任务设置了未达标不允许发布。`
                : `${selected} ${evaluation.label}。${evaluation.label.startsWith("通过率") ? "" : "可以提交，审批人会看到这个结果。"}`}
              <Link
                href={evaluation.runId ? `/agent-evaluation/runs/${evaluation.runId}` : "/agent-evaluation"}
                className="ml-1 text-[color:rgb(var(--primary-6))] no-underline"
              >
                {evaluation.runId ? "查看评测" : "去评测"}
              </Link>
            </>
          }
        />
      ) : null}
      <TargetFields />
      <Form.Item
        label="上线方式"
        field="mode"
        extra={
          <span className={FORM_FIELD_EXTRA_CLASS}>
            {online ? `灰度期间，其余新会话继续使用线上的 ${online.version}。` : "首次上线没有可以对比的线上版本，只能全量发布。"}
          </span>
        }
      >
        <Radio.Group
          options={[
            { value: "canary", label: "灰度发布", disabled: !online },
            { value: "full", label: "全量发布" },
          ]}
        />
      </Form.Item>
      {mode === "canary" ? (
        <Form.Item label="先给多少新会话使用" field="canaryPercent">
          <Radio.Group type="button" options={CANARY_PERCENTS.map((value) => ({ value, label: `${value}%` }))} />
        </Form.Item>
      ) : null}
      <Form.Item
        label="发布说明"
        field="reason"
        rules={[{ required: true, match: /\S/, message: "请填写发布说明" }]}
        extra={
          <span className={FORM_FIELD_EXTRA_CLASS}>
            {steps.length > 0 ? `审批顺序：${steps.join("、")}。全部通过后自动上线。` : "发布没有开启审批，提交后立即上线。"}
          </span>
        }
      >
        <Input.TextArea placeholder="这一版改了什么，为什么现在发布" maxLength={200} showWordLimit autoSize={{ minRows: 3, maxRows: 6 }} />
      </Form.Item>
    </FormDrawer>
  );
}
