"use client";

import type { ReactElement } from "react";
import { DatePicker, Form, Input, InputNumber, Radio, Select } from "@arco-design/web-react";
import { FormDrawer } from "@/components/agentos/shared/form-drawer";
import { OptionCards } from "@/components/agentos/shared/option-cards";
import { FORM_FIELD_EXTRA_CLASS } from "@/components/aiux/patterns/formPageLayout";
import { globalMessage } from "@/components/aiux/patterns/globalMessage";
import {
  addQuotaItem,
  addQuotaItemBoost,
  getItemLimit,
  QUOTA_TARGET_SCOPES,
  updateQuotaItem,
  type QuotaItem,
  type QuotaResource,
  type QuotaTargetScope,
} from "@/lib/mock/agentos/quotas";
import {
  DEFAULT_BOOST_EXPIRES_AT,
  QUOTA_PERIOD_OPTIONS,
  TODAY_DATE,
  type QuotaExceedAction,
  type QuotaPeriod,
} from "@/lib/mock/agentos/usage";

/** 有 item 是编辑，没有就是给 targets 里的某一个新设。 */
export type QuotaDraft =
  | { item: QuotaItem; scope: QuotaTargetScope | "space" }
  | { item?: undefined; scope: QuotaTargetScope; targets: { id: string; name: string }[] };

interface ItemFormValues {
  targetId?: string;
  period?: QuotaPeriod;
  amount?: number;
  alertThreshold: number;
  onExceed: QuotaExceedAction;
}

const MAX_AMOUNT = 10_000_000;

export function QuotaItemDrawer({
  resource,
  draft,
  onClose,
}: {
  resource: QuotaResource;
  draft: QuotaDraft | null;
  onClose: () => void;
}) {
  const [form] = Form.useForm<ItemFormValues>();
  const item = draft?.item;
  const targets = draft && !draft.item ? draft.targets : [];
  const targetLabel = draft && draft.scope !== "space" ? QUOTA_TARGET_SCOPES[draft.scope].label : "";
  const targetInline = draft && draft.scope !== "space" ? QUOTA_TARGET_SCOPES[draft.scope].inline : "";
  const targetName = item?.isDefault ? `${targetLabel}默认值` : item?.targetName;

  const initialValues: ItemFormValues = item
    ? {
        period: item.period,
        amount: item.limit / resource.unitScale,
        alertThreshold: item.alertThreshold,
        onExceed: item.onExceed,
      }
    : { period: "month", alertThreshold: 80, onExceed: "block" };

  return (
    <FormDrawer<ItemFormValues>
      key={item?.id ?? `new-${draft?.scope}`}
      title={item ? `编辑「${targetName}」的${resource.title}配额` : `单独设置${resource.title}配额`}
      visible={Boolean(draft)}
      form={form}
      initialValues={initialValues}
      onClose={onClose}
      onSubmit={({ targetId, period, amount = 0, alertThreshold, onExceed }) => {
        const values = {
          period: resource.kind === "period" ? period : undefined,
          limit: Math.round(amount * resource.unitScale),
          alertThreshold,
          onExceed,
        };
        if (item) {
          updateQuotaItem(item, values);
          globalMessage.ok("保存");
          return;
        }
        const target = targets.find((entry) => entry.id === targetId);
        if (!target || !draft) return;
        addQuotaItem({ ...values, resource: resource.key, scope: draft.scope, targetId: target.id, targetName: target.name });
        globalMessage.ok("设置");
      }}
    >
      {item ? null : (
        <Form.Item label={targetLabel} field="targetId" rules={[{ required: true, message: `请选择${targetInline}`.trim() }]}>
          <Select
            showSearch
            placeholder={`请选择${targetInline}`.trim()}
            filterOption={(input, option) => {
              const { value } = (option as ReactElement<{ value?: string }>).props;
              const name = targets.find((target) => target.id === value)?.name ?? "";
              return name.toLowerCase().includes(input.toLowerCase());
            }}
            options={targets.map((target) => ({ value: target.id, label: target.name }))}
          />
        </Form.Item>
      )}
      {resource.kind === "period" ? (
        <Form.Item
          label="周期"
          field="period"
          extra={<span className={FORM_FIELD_EXTRA_CLASS}>到下一个周期，用量从 0 开始算。</span>}
        >
          <Radio.Group type="button" className="yb-radio-button-group" options={QUOTA_PERIOD_OPTIONS} />
        </Form.Item>
      ) : null}
      <Form.Item label="上限" field="amount" rules={[{ required: true, message: "请输入上限" }]}>
        <InputNumber min={1} max={MAX_AMOUNT} precision={0} suffix={resource.unit} placeholder="请输入上限" style={{ width: 240 }} />
      </Form.Item>
      <Form.Item
        label="提醒线"
        field="alertThreshold"
        rules={[{ required: true, message: "请输入提醒线" }]}
        extra={<span className={FORM_FIELD_EXTRA_CLASS}>用量到这个比例时，通知空间管理员。</span>}
      >
        <InputNumber min={1} max={100} precision={0} suffix="%" style={{ width: 240 }} />
      </Form.Item>
      <Form.Item label="到上限后" field="onExceed">
        <OptionCards columns={2} ariaLabel="到上限后" options={resource.exceed} />
      </Form.Item>
    </FormDrawer>
  );
}

interface BoostFormValues {
  amount?: number;
  expiresAt: string;
  reason: string;
}

export function QuotaBoostDrawer({
  resource,
  item,
  onClose,
}: {
  resource: QuotaResource;
  item: QuotaItem | null;
  onClose: () => void;
}) {
  const [form] = Form.useForm<BoostFormValues>();

  return (
    <FormDrawer<BoostFormValues>
      title={item ? `给「${item.targetName}」临时加额` : "临时加额"}
      visible={Boolean(item)}
      form={form}
      initialValues={{ expiresAt: DEFAULT_BOOST_EXPIRES_AT, reason: "" }}
      onClose={onClose}
      onSubmit={({ amount = 0, expiresAt, reason }) => {
        if (!item) return;
        addQuotaItemBoost(item, { amount: Math.round(amount * resource.unitScale), expiresAt, reason: reason.trim() });
        globalMessage.ok("加额");
      }}
    >
      <Form.Item
        label="增加多少"
        field="amount"
        rules={[{ required: true, message: "请输入增加的数量" }]}
        extra={
          item ? (
            <span className={FORM_FIELD_EXTRA_CLASS}>现在的上限是 {resource.format(getItemLimit(item))}。</span>
          ) : undefined
        }
      >
        <InputNumber min={1} max={MAX_AMOUNT} precision={0} suffix={resource.unit} placeholder="请输入数量" style={{ width: 240 }} />
      </Form.Item>
      <Form.Item
        label="到期日"
        field="expiresAt"
        rules={[{ required: true, message: "请选择到期日" }]}
        extra={<span className={FORM_FIELD_EXTRA_CLASS}>当天 24:00 自动恢复原来的上限，也可以提前取消。</span>}
      >
        <DatePicker
          format="YYYY-MM-DD"
          disabledDate={(current) => current.format("YYYY-MM-DD") <= TODAY_DATE}
          style={{ width: 240 }}
        />
      </Form.Item>
      <Form.Item label="原因" field="reason" rules={[{ required: true, match: /\S/, message: "请填写原因" }]}>
        <Input.TextArea placeholder="如：月底集中评审标书" maxLength={100} showWordLimit autoSize={{ minRows: 3, maxRows: 5 }} />
      </Form.Item>
    </FormDrawer>
  );
}
