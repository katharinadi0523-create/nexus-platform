"use client";

import { spaceLatin } from "@/lib/agentos/text";
import { useEffect, useMemo } from "react";
import { DatePicker, Form, Input, InputNumber, Radio, Select } from "@arco-design/web-react";
import { AgentSelect } from "@/components/agentos/shared/agent-fields";
import { FormDrawer } from "@/components/agentos/shared/form-drawer";
import { OptionCards } from "@/components/agentos/shared/option-cards";
import { FORM_FIELD_EXTRA_CLASS } from "@/components/aiux/patterns/formPageLayout";
import { globalMessage } from "@/components/aiux/patterns/globalMessage";
import { formatCompact } from "@/lib/agentos/format";
import type { AgentRecord } from "@/lib/mock/agentos/agents";
import {
  DEFAULT_BOOST_EXPIRES_AT,
  getEffectiveLimit,
  getRuleUsedTokens,
  getScopeTargetCandidates,
  QUOTA_EXCEED_OPTIONS,
  QUOTA_PERIOD_LABEL,
  QUOTA_PERIOD_OPTIONS,
  TODAY_DATE,
  type QuotaExceedAction,
  type QuotaPeriod,
  type QuotaRule,
  type QuotaScopeConfig,
} from "@/lib/mock/agentos/usage";

const WAN = 10_000;

interface QuotaRuleFormValues {
  targetId?: string;
  period: QuotaPeriod;
  limitWan: number;
  alertThreshold: number;
  onExceed: QuotaExceedAction;
}

export function QuotaRuleDrawer({
  visible,
  scope,
  editingRule,
  existingTargetIds,
  agents,
  onClose,
  onSave,
}: {
  visible: boolean;
  scope: QuotaScopeConfig | null;
  editingRule: QuotaRule | null;
  existingTargetIds: string[];
  agents: AgentRecord[];
  onClose: () => void;
  onSave: (payload: {
    editingId?: string;
    targetId: string;
    targetName: string;
    period: QuotaPeriod;
    limit: number;
    alertThreshold: number;
    onExceed: QuotaExceedAction;
  }) => void;
}) {
  const [form] = Form.useForm<QuotaRuleFormValues>();
  const watchedLimitWan = Form.useWatch("limitWan", form);

  const isEdit = Boolean(editingRule);
  const availableAgents = useMemo(
    () => agents.filter((agent) => !existingTargetIds.includes(agent.id)),
    [agents, existingTargetIds]
  );
  const availableCandidates = useMemo(() => {
    if (!scope) return [];
    return getScopeTargetCandidates(scope, agents).filter(
      (candidate) => !existingTargetIds.includes(candidate.id)
    );
  }, [scope, agents, existingTargetIds]);

  const initialValues = useMemo<Partial<QuotaRuleFormValues>>(() => {
    if (editingRule) {
      return {
        targetId: editingRule.targetId,
        period: editingRule.period,
        limitWan: Math.max(1, Math.round(editingRule.limit / WAN)),
        alertThreshold: editingRule.alertThreshold,
        onExceed: editingRule.onExceed,
      };
    }
    return {
      targetId: undefined,
      period: "month",
      limitWan: scope?.key === "user" ? 6000 : 5000,
      alertThreshold: 80,
      onExceed: "block",
    };
  }, [editingRule, scope]);

  useEffect(() => {
    if (visible && scope) {
      form.setFieldsValue(initialValues);
    }
  }, [visible, scope, initialValues, form]);

  const title = useMemo(() => {
    if (!scope) return "配置配额";
    if (editingRule?.scope === "space") return "编辑空间配额";
    if (editingRule?.isDefault) return `编辑${scope.title}默认配额`;
    return editingRule ? `编辑${spaceLatin(scope.itemLabel)}配额` : `添加${spaceLatin(scope.itemLabel)}配额`;
  }, [editingRule, scope]);

  const resolveTargetName = (targetId: string) => {
    if (editingRule) return editingRule.targetName;
    if (!scope) return targetId;
    return (
      getScopeTargetCandidates(scope, agents).find((candidate) => candidate.id === targetId)?.name ??
      targetId
    );
  };

  const previewLimit =
    typeof watchedLimitWan === "number" && watchedLimitWan > 0
      ? watchedLimitWan
      : initialValues.limitWan ?? 0;

  return (
    <FormDrawer<QuotaRuleFormValues>
      title={title}
      visible={visible && Boolean(scope)}
      form={form}
      initialValues={initialValues}
      onClose={onClose}
      onSubmit={(values) => {
        const targetId = editingRule ? editingRule.targetId : values.targetId ?? "";
        onSave({
          editingId: editingRule?.id,
          targetId,
          targetName: resolveTargetName(targetId),
          period: values.period,
          limit: Math.round(values.limitWan * WAN),
          alertThreshold: values.alertThreshold,
          onExceed: values.onExceed,
        });
        globalMessage.ok(isEdit ? "保存" : "添加");
      }}
    >
      {editingRule ? (
        <div className="mb-4 rounded-[4px] border border-[color:var(--yb-border-2)] bg-[color:var(--color-fill-1)] px-4 py-3 text-[14px] leading-[22px] text-[color:var(--color-text-2)]">
          当前对象：<span className="font-semibold text-[color:var(--color-text-1)]">{editingRule.targetName}</span>
        </div>
      ) : scope?.key === "agent" ? (
        <Form.Item
          label="选择 Agent"
          field="targetId"
          rules={[{ required: true, message: "请选择 Agent" }]}
          extra={
            availableAgents.length === 0 ? (
              <span className={FORM_FIELD_EXTRA_CLASS}>本空间所有 Agent 均已单独设置配额。</span>
            ) : undefined
          }
        >
          <AgentSelect agents={availableAgents} placeholder="请选择未单独设置的 Agent" />
        </Form.Item>
      ) : scope ? (
        <Form.Item
          label={`选择${scope.itemLabel}`}
          field="targetId"
          rules={[{ required: true, message: `请选择${scope.itemLabel}` }]}
          extra={
            availableCandidates.length === 0 ? (
              <span className={FORM_FIELD_EXTRA_CLASS}>全部{spaceLatin(scope.itemLabel)}均已单独设置配额。</span>
            ) : undefined
          }
        >
          <Select placeholder={`请选择未单独设置的${scope.itemLabel}`} showSearch>
            {availableCandidates.map((candidate) => (
              <Select.Option key={candidate.id} value={candidate.id}>
                {candidate.name}
              </Select.Option>
            ))}
          </Select>
        </Form.Item>
      ) : null}

      <Form.Item label="周期" field="period" rules={[{ required: true, message: "请选择周期" }]}>
        <Radio.Group type="button" className="yb-radio-button-group">
          {QUOTA_PERIOD_OPTIONS.map((option) => (
            <Radio key={option.value} value={option.value}>
              {option.label}
            </Radio>
          ))}
        </Radio.Group>
      </Form.Item>

      <Form.Item
        label="配额数量"
        field="limitWan"
        rules={[
          { required: true, message: "请输入配额数量" },
          {
            validator: (value, callback) => {
              if (typeof value !== "number" || value < 1) {
                callback("数量需大于等于 1 万 Token");
                return;
              }
              callback();
            },
          },
        ]}
        extra={
          <span className={FORM_FIELD_EXTRA_CLASS}>
            {previewLimit > 0 ? `折合 ${formatCompact(previewLimit * WAN)} Token` : "按万 Token 填写"}
          </span>
        }
      >
        <InputNumber min={1} max={1_000_000} precision={0} step={500} suffix="万 Token" placeholder="请输入数量" />
      </Form.Item>

      <Form.Item
        label="提醒线"
        field="alertThreshold"
        rules={[
          { required: true, message: "请输入提醒线" },
          {
            validator: (value, callback) => {
              if (typeof value !== "number" || value < 1 || value > 100) {
                callback("提醒线范围为 1% 至 100%");
                return;
              }
              callback();
            },
          },
        ]}
        extra={<span className={FORM_FIELD_EXTRA_CLASS}>达到该比例后在列表中标黄提醒，默认 80%。</span>}
      >
        <InputNumber min={1} max={100} precision={0} suffix="%" placeholder="80" />
      </Form.Item>

      <Form.Item label="用完后" field="onExceed" rules={[{ required: true, message: "请选择用完后的处理方式" }]}>
        <OptionCards columns={2} ariaLabel="用完后处理方式" options={QUOTA_EXCEED_OPTIONS} />
      </Form.Item>
    </FormDrawer>
  );
}

interface TempBoostFormValues {
  amountWan: number;
  expiresAt: string;
  reason: string;
}

export function TempBoostDrawer({
  visible,
  rule,
  onClose,
  onSubmit,
}: {
  visible: boolean;
  rule: QuotaRule | null;
  onClose: () => void;
  onSubmit: (ruleId: string, input: { amount: number; expiresAt: string; reason: string }) => void;
}) {
  const [form] = Form.useForm<TempBoostFormValues>();
  const watchedAmountWan = Form.useWatch("amountWan", form);

  const initialValues = useMemo<Partial<TempBoostFormValues>>(
    () => ({
      amountWan: 500,
      expiresAt: DEFAULT_BOOST_EXPIRES_AT,
      reason: "",
    }),
    []
  );

  useEffect(() => {
    if (visible && rule) {
      form.setFieldsValue(initialValues);
    }
  }, [visible, rule, initialValues, form]);

  const currentEffective = rule ? getEffectiveLimit(rule) : 0;
  const currentUsed = rule && !rule.isDefault ? getRuleUsedTokens(rule) : null;
  const previewAdd =
    typeof watchedAmountWan === "number" && watchedAmountWan > 0 ? watchedAmountWan * WAN : 500 * WAN;

  return (
    <FormDrawer<TempBoostFormValues>
      title="临时加额"
      visible={visible && Boolean(rule)}
      form={form}
      initialValues={initialValues}
      onClose={onClose}
      onSubmit={(values) => {
        if (!rule) return;
        onSubmit(rule.id, {
          amount: Math.round(values.amountWan * WAN),
          expiresAt: values.expiresAt,
          reason: values.reason.trim(),
        });
        globalMessage.ok("临时加额");
      }}
    >
      {rule ? (
        <div className="mb-4 rounded-[4px] border border-[color:var(--yb-border-2)] bg-[color:var(--color-fill-1)] px-4 py-3 text-[14px] leading-[22px] text-[color:var(--color-text-2)]">
          <div>
            配额对象：<span className="font-semibold text-[color:var(--color-text-1)]">{rule.targetName}</span>
          </div>
          <div className="mt-1 text-[13px] text-[color:var(--color-text-3)]">
            当前{QUOTA_PERIOD_LABEL[rule.period]}上限 {formatCompact(currentEffective)}
            {currentUsed !== null ? ` · 已用 ${formatCompact(currentUsed)}` : ""}
          </div>
        </div>
      ) : null}

      <Form.Item
        label="增加额度"
        field="amountWan"
        rules={[
          { required: true, message: "请输入增加额度" },
          {
            validator: (value, callback) => {
              if (typeof value !== "number" || value < 1) {
                callback("增加额度需大于等于 1 万 Token");
                return;
              }
              callback();
            },
          },
        ]}
        extra={
          <span className={FORM_FIELD_EXTRA_CLASS}>
            生效后上限增至 {formatCompact(currentEffective + previewAdd)} Token，到期自动恢复原配额。
          </span>
        }
      >
        <InputNumber min={1} max={500_000} precision={0} step={100} suffix="万 Token" placeholder="例如：500" />
      </Form.Item>

      <Form.Item
        label="失效日期"
        field="expiresAt"
        rules={[{ required: true, message: "请选择失效日期" }]}
        extra={<span className={FORM_FIELD_EXTRA_CLASS}>失效当天 24:00 自动收回临时额度，也可随时提前取消。</span>}
      >
        <DatePicker
          format="YYYY-MM-DD"
          defaultPickerValue={DEFAULT_BOOST_EXPIRES_AT}
          placeholder="请选择失效日期"
          disabledDate={(current) => current.format("YYYY-MM-DD") <= TODAY_DATE}
          style={{ width: "100%" }}
        />
      </Form.Item>

      <Form.Item
        label="原因"
        field="reason"
        rules={[{ required: true, message: "请填写临时加额原因" }]}
      >
        <Input.TextArea
          placeholder="例如：年底版本评审任务集中，临时放宽额度"
          maxLength={120}
          showWordLimit
          autoSize={{ minRows: 3, maxRows: 5 }}
        />
      </Form.Item>
    </FormDrawer>
  );
}
