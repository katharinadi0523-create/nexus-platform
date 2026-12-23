"use client";

import { useMemo, useState } from "react";
import { Checkbox, Form, InputNumber, Input, Link as ArcoLink, Radio, Switch, Table } from "@arco-design/web-react";
import { DataTable } from "@/components/agentos/shared/data-table";
import { FormDrawer } from "@/components/agentos/shared/form-drawer";
import { SectionCard } from "@/components/agentos/shared/section-card";
import { ListTableStatusDot, STATUS_DOT_COLOR } from "@/components/aiux/components/ListTableStatusDot";
import { TableColumnFilterTitle } from "@/components/aiux/components/TableColumnFilterTitle";
import { TableEllipsisCell } from "@/components/aiux/components/TableEllipsisCell";
import { FORM_FIELD_EXTRA_CLASS } from "@/components/aiux/patterns/formPageLayout";
import { globalMessage } from "@/components/aiux/patterns/globalMessage";
import { parseNetworkTargetLines } from "@/lib/agentos/permission-rules";
import {
  FILE_TYPE_GROUPS,
  fileTypeShortLabel,
  saveTransferRule,
  TRANSFER_DIRECTIONS,
  TRANSFER_HIT_ACTIONS,
  TRANSFER_HIT_LABEL,
  TRANSFER_RECORDS,
  TRANSFER_RESULT_LABEL,
  transferDirectionLabel,
  useSecurityControls,
  type TransferHitAction,
  type TransferRecord,
  type TransferResult,
  type TransferRule,
} from "@/lib/mock/agentos/security-controls";

const RESULT_COLOR: Record<TransferResult, string> = {
  passed: STATUS_DOT_COLOR.success,
  masked: STATUS_DOT_COLOR.processing,
  pending: STATUS_DOT_COLOR.warning,
  blocked: STATUS_DOT_COLOR.failed,
};

const DIRECTION_OPTIONS = TRANSFER_DIRECTIONS.map(({ value, label }) => ({ value, label }));
const RESULT_OPTIONS = (Object.keys(TRANSFER_RESULT_LABEL) as TransferResult[]).map((value) => ({
  value,
  label: TRANSFER_RESULT_LABEL[value],
}));

interface TransferFormValues {
  fileTypes: string[];
  maxFileMb: number;
  dailyLimitMb: number;
  inspect: boolean;
  hitAction: TransferHitAction;
  targetsText: string;
}

export function FileTransferTab() {
  const { transfers } = useSecurityControls();
  const [form] = Form.useForm<TransferFormValues>();
  const inspect = Form.useWatch("inspect", form) as boolean | undefined;
  const [editing, setEditing] = useState<TransferRule | null>(null);
  const [directionFilter, setDirectionFilter] = useState<string | null>(null);
  const [resultFilter, setResultFilter] = useState<string | null>(null);

  const records = useMemo(
    () =>
      TRANSFER_RECORDS.filter(
        (record) =>
          (!directionFilter || record.direction === directionFilter) && (!resultFilter || record.result === resultFilter)
      ),
    [directionFilter, resultFilter]
  );

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <SectionCard title="传输规则" description="分上传、下载、外发三个方向设置，对本空间所有智能体生效。">
        <div className="min-w-0 overflow-x-auto">
          <Table<TransferRule>
            className="service-manage-table data-source-manage-table"
            border={false}
            pagination={false}
            rowKey="direction"
            data={transfers}
            scroll={{ x: 1080 }}
            columns={[
              {
                title: "方向",
                width: 250,
                render: (_: unknown, row) => (
                  <div>
                    <div className="font-medium text-[color:var(--color-text-1)]">{transferDirectionLabel(row.direction)}</div>
                    <div className="text-[12px] leading-[18px] text-[color:var(--color-text-3)]">
                      {TRANSFER_DIRECTIONS.find((item) => item.value === row.direction)?.description}
                    </div>
                  </div>
                ),
              },
              {
                title: "允许的文件",
                width: 230,
                render: (_: unknown, row) => {
                  const text = row.fileTypes.map(fileTypeShortLabel).join("、");
                  return <TableEllipsisCell tooltip={text}>{text}</TableEllipsisCell>;
                },
              },
              { title: "单个文件", width: 100, render: (_: unknown, row) => `${row.maxFileMb} MB` },
              { title: "每人每天", width: 100, render: (_: unknown, row) => `${row.dailyLimitMb} MB` },
              {
                title: "发现敏感内容",
                width: 130,
                render: (_: unknown, row) => (row.inspect ? TRANSFER_HIT_LABEL[row.hitAction] : "不检查"),
              },
              {
                title: "允许发到",
                width: 110,
                render: (_: unknown, row) => {
                  if (row.direction !== "outbound") return "—";
                  if (row.allowedTargets.length === 0) return "未开放";
                  const text = row.allowedTargets.join("、");
                  return <TableEllipsisCell tooltip={text}>{`${row.allowedTargets.length} 个域名`}</TableEllipsisCell>;
                },
              },
              {
                title: "允许",
                width: 80,
                render: (_: unknown, row) => (
                  <Switch
                    size="small"
                    checked={row.enabled}
                    aria-label={`允许${transferDirectionLabel(row.direction)}`}
                    onChange={(enabled) => {
                      saveTransferRule({ ...row, enabled });
                      globalMessage.ok(enabled ? "开启" : "关闭");
                    }}
                  />
                ),
              },
              {
                title: "操作",
                width: 80,
                fixed: "right",
                render: (_: unknown, row) => (
                  <span className="service-manage-actions inline-flex items-center gap-3">
                    <ArcoLink onClick={() => setEditing(row)}>编辑</ArcoLink>
                  </span>
                ),
              },
            ]}
          />
        </div>
      </SectionCard>

      <SectionCard title="传输记录">
        <DataTable<TransferRecord>
          rows={records}
          rowKey={(row) => row.id}
          searchPlaceholder="搜索文件、使用人或智能体"
          searchText={(row) => `${row.fileName} ${row.user} ${row.agentName} ${row.target ?? ""}`}
          scrollX={1130}
          columns={[
            {
              title: "文件",
              width: 150,
              render: (_: unknown, row) => <TableEllipsisCell tooltip={row.fileName}>{row.fileName}</TableEllipsisCell>,
            },
            { title: "大小", width: 95, render: (_: unknown, row) => `${row.sizeMb} MB` },
            {
              title: (
                <TableColumnFilterTitle
                  title="方向"
                  options={DIRECTION_OPTIONS}
                  value={directionFilter}
                  onChange={setDirectionFilter}
                />
              ),
              width: 93,
              render: (_: unknown, row) => transferDirectionLabel(row.direction),
            },
            { title: "使用人", dataIndex: "user", width: 80 },
            { title: "智能体", dataIndex: "agentName", width: 155 },
            {
              title: "目标",
              width: 150,
              render: (_: unknown, row) =>
                row.target ? <TableEllipsisCell tooltip={row.target}>{row.target}</TableEllipsisCell> : "—",
            },
            {
              title: (
                <TableColumnFilterTitle title="结果" options={RESULT_OPTIONS} value={resultFilter} onChange={setResultFilter} />
              ),
              width: 120,
              render: (_: unknown, row) => (
                <ListTableStatusDot color={RESULT_COLOR[row.result]} label={TRANSFER_RESULT_LABEL[row.result]} />
              ),
            },
            {
              title: "原因",
              width: 140,
              render: (_: unknown, row) =>
                row.reason ? <TableEllipsisCell tooltip={row.reason}>{row.reason}</TableEllipsisCell> : "—",
            },
            { title: "时间", dataIndex: "time", width: 165 },
          ]}
        />
      </SectionCard>

      <FormDrawer<TransferFormValues>
        key={editing?.direction ?? "transfer"}
        title={editing ? `编辑${transferDirectionLabel(editing.direction)}规则` : "编辑规则"}
        visible={Boolean(editing)}
        form={form}
        initialValues={editing ? { ...editing, targetsText: editing.allowedTargets.join("\n") } : undefined}
        onClose={() => setEditing(null)}
        onSubmit={({ targetsText, ...values }) => {
          if (!editing) return;
          saveTransferRule({
            ...editing,
            ...values,
            hitAction: values.hitAction ?? editing.hitAction,
            allowedTargets:
              editing.direction === "outbound" ? parseNetworkTargetLines(targetsText ?? "").targets : editing.allowedTargets,
          });
          globalMessage.ok("保存");
        }}
      >
        <Form.Item
          label="允许的文件"
          field="fileTypes"
          rules={[{ required: true, type: "array", minLength: 1, message: "请至少选一类文件" }]}
        >
          <Checkbox.Group direction="vertical" options={FILE_TYPE_GROUPS.map(({ value, label }) => ({ value, label }))} />
        </Form.Item>
        <Form.Item label="单个文件最大" field="maxFileMb" rules={[{ required: true, message: "请输入大小" }]}>
          <InputNumber min={1} max={2048} precision={0} suffix="MB" style={{ width: 200 }} />
        </Form.Item>
        <Form.Item
          label="每人每天最多"
          field="dailyLimitMb"
          dependencies={["maxFileMb"]}
          rules={[
            {
              required: true,
              validator: (value: number | undefined, callback) => {
                if (typeof value !== "number") callback("请输入大小");
                else if (value < Number(form.getFieldValue("maxFileMb") ?? 0)) callback("不能小于单个文件的上限");
                else callback();
              },
            },
          ]}
        >
          <InputNumber min={1} max={102400} precision={0} suffix="MB" style={{ width: 200 }} />
        </Form.Item>
        {editing?.direction === "outbound" ? (
          <Form.Item
            label="允许发到哪些域名"
            field="targetsText"
            rules={[
              {
                validator: (value: string | undefined, callback) => {
                  const { errors } = parseNetworkTargetLines(value ?? "");
                  callback(errors.length > 0 ? errors[0].message : undefined);
                },
              },
            ]}
            extra={<span className={FORM_FIELD_EXTRA_CLASS}>每行一个域名。留空表示不能外发到任何地方。</span>}
          >
            <Input.TextArea placeholder="supplier.example.com" autoSize={{ minRows: 3, maxRows: 8 }} />
          </Form.Item>
        ) : null}
        <Form.Item
          label="检查敏感内容"
          field="inspect"
          triggerPropName="checked"
          extra={<span className={FORM_FIELD_EXTRA_CLASS}>按“数据访问”里的敏感字段和安全词库检查文件内容。</span>}
        >
          <Switch />
        </Form.Item>
        {(inspect ?? editing?.inspect) ? (
          <Form.Item label="发现敏感内容时" field="hitAction">
            <Radio.Group type="button" className="yb-radio-button-group" options={TRANSFER_HIT_ACTIONS} />
          </Form.Item>
        ) : null}
      </FormDrawer>
    </div>
  );
}
