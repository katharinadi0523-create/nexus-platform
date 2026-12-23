"use client";

import { useState } from "react";
import {
  Button,
  Form,
  Input,
  InputNumber,
  Link as ArcoLink,
  Modal,
  Radio,
  Select,
  Switch,
  Tag,
} from "@arco-design/web-react";
import { IconPlus } from "@arco-design/web-react/icon";
import { DataTable } from "@/components/agentos/shared/data-table";
import { FormDrawer } from "@/components/agentos/shared/form-drawer";
import { TableEllipsisCell } from "@/components/aiux/components/TableEllipsisCell";
import { FORM_FIELD_EXTRA_CLASS } from "@/components/aiux/patterns/formPageLayout";
import { globalMessage } from "@/components/aiux/patterns/globalMessage";
import {
  APPROVER_TYPES,
  deleteApprovalRule,
  RISK_LEVEL_LABEL,
  saveApprovalRule,
  setApprovalRuleEnabled,
  TIMEOUT_ACTION_LABEL,
  TIMEOUT_ACTIONS,
  type ApprovalRule,
  type ApprovalRuleInput,
  type ApproverType,
  type RiskLevel,
} from "@/lib/mock/agentos/security-controls";
import { SPACE_USERS } from "@/lib/mock/agentos/usage";

const NEW_RULE: ApprovalRuleInput = {
  name: "",
  condition: "",
  risk: "high",
  approverType: "owner",
  approvers: [],
  requireAll: false,
  timeoutMinutes: 60,
  onTimeout: "reject",
};

const RISK_OPTIONS = (Object.keys(RISK_LEVEL_LABEL) as RiskLevel[]).map((value) => ({
  value,
  label: RISK_LEVEL_LABEL[value],
}));

const REQUIRE_OPTIONS = [
  { value: 0, label: "一人同意即可" },
  { value: 1, label: "全部同意" },
];

type RuleFormValues = Omit<ApprovalRuleInput, "requireAll"> & { requireAll: number };

function approverText(rule: ApprovalRule) {
  if (rule.approverType !== "member") return APPROVER_TYPES.find((item) => item.value === rule.approverType)?.label ?? "—";
  const suffix = rule.approvers.length > 1 ? (rule.requireAll ? "（全部同意）" : "（一人同意）") : "";
  return `${rule.approvers.join("、")}${suffix}`;
}

function durationText(minutes: number) {
  return minutes % 60 === 0 ? `${minutes / 60} 小时` : `${minutes} 分钟`;
}

export function RiskTag({ risk }: { risk: RiskLevel }) {
  return (
    <Tag size="small" color={risk === "critical" ? "red" : "orange"}>
      {RISK_LEVEL_LABEL[risk]}
    </Tag>
  );
}

export function ApprovalRulesPanel({ rules }: { rules: ApprovalRule[] }) {
  const [form] = Form.useForm<RuleFormValues>();
  const [draft, setDraft] = useState<{ rule?: ApprovalRule; values: ApprovalRuleInput } | null>(null);
  const watchedType = Form.useWatch("approverType", form) as ApproverType | undefined;
  const watchedApprovers = Form.useWatch("approvers", form) as string[] | undefined;
  const approverType = watchedType ?? draft?.values.approverType;
  const approverCount = (watchedApprovers ?? draft?.values.approvers ?? []).length;

  const toggleRule = (rule: ApprovalRule, enabled: boolean) => {
    if (enabled) {
      setApprovalRuleEnabled(rule.id, true);
      globalMessage.ok("启用");
      return;
    }
    Modal.confirm({
      title: `确定要停用「${rule.name}」吗？`,
      content: "停用后智能体做这个动作不再经过人工审批，只受防护策略约束。",
      okText: "确定",
      cancelText: "取消",
      onOk: () => {
        setApprovalRuleEnabled(rule.id, false);
        globalMessage.ok("停用");
      },
    });
  };

  const confirmDelete = (rule: ApprovalRule) =>
    Modal.confirm({
      title: `确定要删除「${rule.name}」吗？`,
      content: "删除后不能恢复，这个动作不再经过人工审批。已有的审批记录会保留。",
      okText: "确定",
      cancelText: "取消",
      onOk: () => {
        deleteApprovalRule(rule.id);
        globalMessage.ok("删除");
      },
    });

  return (
    <>
      <DataTable<ApprovalRule>
        rows={rules}
        rowKey={(row) => row.id}
        searchPlaceholder="搜索动作或触发条件"
        searchText={(row) => `${row.name} ${row.condition}`}
        scrollX={1110}
        actions={
          <Button type="primary" icon={<IconPlus />} onClick={() => setDraft({ values: NEW_RULE })}>
            创建规则
          </Button>
        }
        columns={[
          {
            title: "动作",
            width: 200,
            render: (_: unknown, row) => (
              <TableEllipsisCell tooltip={row.name}>
                <span className="font-medium text-[color:var(--color-text-1)]">{row.name}</span>
              </TableEllipsisCell>
            ),
          },
          {
            title: "什么情况要审批",
            width: 250,
            render: (_: unknown, row) => <TableEllipsisCell tooltip={row.condition}>{row.condition}</TableEllipsisCell>,
          },
          { title: "风险", width: 80, render: (_: unknown, row) => <RiskTag risk={row.risk} /> },
          {
            title: "审批人",
            width: 210,
            render: (_: unknown, row) => <TableEllipsisCell tooltip={approverText(row)}>{approverText(row)}</TableEllipsisCell>,
          },
          {
            title: "超时",
            width: 190,
            render: (_: unknown, row) => `${durationText(row.timeoutMinutes)}后${TIMEOUT_ACTION_LABEL[row.onTimeout]}`,
          },
          {
            title: "启用",
            width: 70,
            render: (_: unknown, row) => (
              <Switch
                size="small"
                checked={row.enabled}
                aria-label={`启用${row.name}`}
                onChange={(enabled) => toggleRule(row, enabled)}
              />
            ),
          },
          {
            title: "操作",
            width: 110,
            fixed: "right",
            render: (_: unknown, row) => (
              <span className="service-manage-actions inline-flex items-center gap-3">
                <ArcoLink onClick={() => setDraft({ rule: row, values: row })}>编辑</ArcoLink>
                {row.builtin ? null : (
                  <ArcoLink status="error" onClick={() => confirmDelete(row)}>
                    删除
                  </ArcoLink>
                )}
              </span>
            ),
          },
        ]}
      />

      <FormDrawer<RuleFormValues>
        key={draft?.rule?.id ?? "new-rule"}
        title={draft?.rule ? "编辑审批规则" : "创建审批规则"}
        visible={Boolean(draft)}
        form={form}
        initialValues={draft ? { ...draft.values, requireAll: draft.values.requireAll ? 1 : 0 } : undefined}
        onClose={() => setDraft(null)}
        onSubmit={(values) => {
          const base = draft?.values ?? NEW_RULE;
          const byMember = values.approverType === "member";
          const approvers = byMember ? (values.approvers ?? []) : [];
          saveApprovalRule(
            {
              name: (values.name ?? base.name).trim(),
              condition: (values.condition ?? base.condition).trim(),
              risk: values.risk,
              approverType: values.approverType,
              approvers,
              requireAll: approvers.length > 1 && values.requireAll === 1,
              timeoutMinutes: values.timeoutMinutes,
              onTimeout: values.approverType === "admin" ? "reject" : values.onTimeout,
            },
            draft?.rule?.id
          );
          globalMessage.ok(draft?.rule ? "保存" : "创建");
        }}
      >
        <Form.Item
          label="动作"
          field="name"
          disabled={draft?.rule?.builtin}
          extra={
            draft?.rule?.builtin ? (
              <span className={FORM_FIELD_EXTRA_CLASS}>内置规则的动作不能改，其他设置可以改。</span>
            ) : undefined
          }
          rules={[{ required: true, match: /\S/, message: "请输入动作" }]}
        >
          <Input placeholder="如：修改合同金额" maxLength={30} showWordLimit />
        </Form.Item>
        <Form.Item
          label="什么情况要审批"
          field="condition"
          rules={[{ required: true, match: /\S/, message: "请写明触发条件" }]}
        >
          <Input.TextArea placeholder="如：修改后的金额比原来高 10% 以上" maxLength={100} showWordLimit autoSize={{ minRows: 2, maxRows: 4 }} />
        </Form.Item>
        <Form.Item label="风险" field="risk">
          <Radio.Group type="button" className="yb-radio-button-group" options={RISK_OPTIONS} />
        </Form.Item>
        <Form.Item label="审批人" field="approverType">
          <Radio.Group type="button" className="yb-radio-button-group" options={APPROVER_TYPES} />
        </Form.Item>
        {approverType === "member" ? (
          <Form.Item
            label="人员"
            field="approvers"
            rules={[{ required: true, type: "array", minLength: 1, message: "请选择人员" }]}
          >
            <Select mode="multiple" allowClear placeholder="请选择人员" options={[...SPACE_USERS]} />
          </Form.Item>
        ) : null}
        {approverType === "member" && approverCount > 1 ? (
          <Form.Item label="几个人同意才通过" field="requireAll">
            <Radio.Group type="button" className="yb-radio-button-group" options={REQUIRE_OPTIONS} />
          </Form.Item>
        ) : null}
        <Form.Item label="等待多久算超时" field="timeoutMinutes" rules={[{ required: true, message: "请输入时间" }]}>
          <InputNumber min={5} max={10080} precision={0} suffix="分钟" style={{ width: 200 }} />
        </Form.Item>
        {approverType === "admin" ? null : (
          <Form.Item label="超时后" field="onTimeout">
            <Radio.Group type="button" className="yb-radio-button-group" options={TIMEOUT_ACTIONS} />
          </Form.Item>
        )}
        <p className={FORM_FIELD_EXTRA_CLASS}>没有人在线的任务（API 调用、自动化任务）也会等审批，超时后按上面的设置处理。</p>
      </FormDrawer>
    </>
  );
}
