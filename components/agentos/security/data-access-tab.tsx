"use client";

import { useState } from "react";
import { Button, Form, Input, InputNumber, Link as ArcoLink, Modal, Radio, Select, Switch, Table } from "@arco-design/web-react";
import { IconPlus } from "@arco-design/web-react/icon";
import { FormDrawer } from "@/components/agentos/shared/form-drawer";
import { OptionCards } from "@/components/agentos/shared/option-cards";
import { SectionCard } from "@/components/agentos/shared/section-card";
import { ListTableStatusDot, STATUS_DOT_COLOR } from "@/components/aiux/components/ListTableStatusDot";
import { TableEllipsisCell } from "@/components/aiux/components/TableEllipsisCell";
import { FORM_FIELD_EXTRA_CLASS } from "@/components/aiux/patterns/formPageLayout";
import { globalMessage } from "@/components/aiux/patterns/globalMessage";
import { LIST_TABLE_NO_DATA_ELEMENT } from "@/components/aiux/patterns/listTableNoDataElement";
import { useAgents } from "@/lib/agentos/agent-store";
import {
  DATA_ACCESS_ACTION_LABEL,
  DATA_ACCESS_ACTIONS,
  deleteSensitiveField,
  FIELD_MASK_LABEL,
  FIELD_MASK_MODES,
  saveDataLevelRule,
  saveMaxRows,
  saveSensitiveField,
  setSensitiveFieldEnabled,
  useSecurityControls,
  type DataAccessAction,
  type DataLevelRule,
  type FieldMaskMode,
  type SensitiveFieldRule,
} from "@/lib/mock/agentos/security-controls";

const TABLE_CLASS = "service-manage-table service-manage-list-table--row48-flex";

const ACTION_COLOR: Record<DataAccessAction, string> = {
  allow: STATUS_DOT_COLOR.success,
  approve: STATUS_DOT_COLOR.warning,
  deny: STATUS_DOT_COLOR.failed,
};

const MASK_CARDS = FIELD_MASK_MODES.map(({ value, label, description }) => ({ value, title: label, description }));

type LevelFormValues = Omit<DataLevelRule, "level">;
type FieldFormValues = { name: string; fieldNames: string; mode: FieldMaskMode };

function ActionDot({ action }: { action: DataAccessAction }) {
  return <ListTableStatusDot color={ACTION_COLOR[action]} label={DATA_ACCESS_ACTION_LABEL[action]} />;
}

export function DataAccessTab() {
  const { levels, fields, maxRows } = useSecurityControls();
  const agents = useAgents();
  const [levelForm] = Form.useForm<LevelFormValues>();
  const [fieldForm] = Form.useForm<FieldFormValues>();
  const [editingLevel, setEditingLevel] = useState<DataLevelRule | null>(null);
  const [fieldDraft, setFieldDraft] = useState<{ id?: string; values: FieldFormValues } | null>(null);

  const agentNames = (ids: string[]) =>
    agents
      .filter((agent) => ids.includes(agent.id))
      .map((agent) => agent.name)
      .join("、");

  const confirmDeleteField = (field: SensitiveFieldRule) =>
    Modal.confirm({
      title: `确定要删除「${field.name}」吗？`,
      content: "删除后，查询结果里的这类字段不再处理。",
      okText: "确定",
      cancelText: "取消",
      onOk: () => {
        deleteSensitiveField(field.id);
        globalMessage.ok("删除");
      },
    });

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <SectionCard
        title="按密级控制"
        description="智能体读写知识库、数据库和记忆库时，按数据的密级处理。使用人自己的密级不够时，始终不能访问。"
      >
        <div className="min-w-0 overflow-x-auto">
          <Table<DataLevelRule>
            className={TABLE_CLASS}
            border={false}
            pagination={false}
            rowKey="level"
            data={levels}
            scroll={{ x: 880 }}
            columns={[
              {
                title: "密级",
                width: 90,
                render: (_: unknown, row) => <span className="font-medium text-[color:var(--color-text-1)]">{row.level}</span>,
              },
              { title: "读取", width: 130, render: (_: unknown, row) => <ActionDot action={row.read} /> },
              { title: "写入", width: 130, render: (_: unknown, row) => <ActionDot action={row.write} /> },
              { title: "发给外部模型", width: 130, render: (_: unknown, row) => (row.externalModel ? "允许" : "不允许") },
              {
                title: "单独放行的智能体",
                width: 280,
                render: (_: unknown, row) => {
                  const names = agentNames(row.exemptAgentIds);
                  return names ? <TableEllipsisCell tooltip={names}>{names}</TableEllipsisCell> : "—";
                },
              },
              {
                title: "操作",
                width: 80,
                fixed: "right",
                render: (_: unknown, row) => (
                  <span className="service-manage-actions inline-flex items-center gap-3">
                    <ArcoLink onClick={() => setEditingLevel(row)}>编辑</ArcoLink>
                  </span>
                ),
              },
            ]}
          />
        </div>
      </SectionCard>

      <SectionCard
        title="敏感字段"
        description="查询数据库时按字段名识别，处理后再交给智能体。对话里的个人信息由基础管控检查。"
        extra={
          <Button
            type="primary"
            icon={<IconPlus />}
            onClick={() => setFieldDraft({ values: { name: "", fieldNames: "", mode: "mask" } })}
          >
            添加字段
          </Button>
        }
      >
        <div className="min-w-0 overflow-x-auto">
          <Table<SensitiveFieldRule>
            className={TABLE_CLASS}
            border={false}
            pagination={false}
            rowKey="id"
            data={fields}
            noDataElement={LIST_TABLE_NO_DATA_ELEMENT}
            scroll={{ x: 880 }}
            columns={[
              {
                title: "字段",
                width: 130,
                render: (_: unknown, row) => <span className="font-medium text-[color:var(--color-text-1)]">{row.name}</span>,
              },
              {
                title: "识别的字段名",
                width: 230,
                render: (_: unknown, row) => <TableEllipsisCell tooltip={row.fieldNames}>{row.fieldNames}</TableEllipsisCell>,
              },
              { title: "处理方式", width: 110, render: (_: unknown, row) => FIELD_MASK_LABEL[row.mode] },
              { title: "返回效果", dataIndex: "sample", width: 180 },
              {
                title: "启用",
                width: 80,
                render: (_: unknown, row) => (
                  <Switch
                    size="small"
                    checked={row.enabled}
                    aria-label={`启用${row.name}`}
                    onChange={(enabled) => {
                      setSensitiveFieldEnabled(row.id, enabled);
                      globalMessage.ok(enabled ? "启用" : "停用");
                    }}
                  />
                ),
              },
              {
                title: "操作",
                width: 110,
                fixed: "right",
                render: (_: unknown, row) => (
                  <span className="service-manage-actions inline-flex items-center gap-3">
                    <ArcoLink onClick={() => setFieldDraft({ id: row.id, values: row })}>编辑</ArcoLink>
                    <ArcoLink status="error" onClick={() => confirmDeleteField(row)}>
                      删除
                    </ArcoLink>
                  </span>
                ),
              },
            ]}
          />
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-[color:var(--yb-border-2)] pt-4 text-[14px] leading-[22px] text-[color:var(--color-text-2)]">
          <span id="max-rows-label">一次查询最多返回</span>
          <InputNumber
            key={maxRows}
            min={1}
            max={100000}
            precision={0}
            defaultValue={maxRows}
            suffix="行"
            style={{ width: 160 }}
            aria-labelledby="max-rows-label"
            onBlur={(event) => {
              const next = Number(event.target.value);
              if (!Number.isInteger(next) || next < 1 || next > 100000 || next === maxRows) return;
              saveMaxRows(next);
              globalMessage.ok("保存");
            }}
          />
          <span className="text-[color:var(--color-text-3)]">超出的部分不返回，并告诉智能体结果不完整。</span>
        </div>
      </SectionCard>

      <FormDrawer<LevelFormValues>
        key={editingLevel?.level ?? "level"}
        title={editingLevel ? `编辑「${editingLevel.level}」数据的访问规则` : "编辑访问规则"}
        visible={Boolean(editingLevel)}
        form={levelForm}
        initialValues={editingLevel ?? undefined}
        onClose={() => setEditingLevel(null)}
        onSubmit={(values) => {
          if (!editingLevel) return;
          saveDataLevelRule({ ...editingLevel, ...values, exemptAgentIds: values.exemptAgentIds ?? [] });
          globalMessage.ok("保存");
        }}
      >
        <Form.Item label="读取" field="read">
          <Radio.Group type="button" className="yb-radio-button-group" options={DATA_ACCESS_ACTIONS} />
        </Form.Item>
        <Form.Item label="写入" field="write">
          <Radio.Group type="button" className="yb-radio-button-group" options={DATA_ACCESS_ACTIONS} />
        </Form.Item>
        <Form.Item
          label="允许发给外部模型"
          field="externalModel"
          triggerPropName="checked"
          extra={<span className={FORM_FIELD_EXTRA_CLASS}>关闭后，用到这类数据的会话只能选平台内部署的模型。</span>}
        >
          <Switch />
        </Form.Item>
        <Form.Item
          label="单独放行的智能体"
          field="exemptAgentIds"
          extra={<span className={FORM_FIELD_EXTRA_CLASS}>这些智能体可以直接读写，不用审批。发给外部模型的限制仍然生效。</span>}
        >
          <Select
            mode="multiple"
            allowClear
            placeholder="不选表示没有例外"
            options={agents.map((agent) => ({ value: agent.id, label: agent.name }))}
          />
        </Form.Item>
      </FormDrawer>

      <FormDrawer<FieldFormValues>
        key={fieldDraft?.id ?? "new-field"}
        title={fieldDraft?.id ? "编辑敏感字段" : "添加敏感字段"}
        visible={Boolean(fieldDraft)}
        form={fieldForm}
        initialValues={fieldDraft?.values}
        onClose={() => setFieldDraft(null)}
        onSubmit={({ name, fieldNames, mode }) => {
          const normalized = fieldNames
            .split(/[,，\s]+/)
            .filter(Boolean)
            .join(", ");
          saveSensitiveField({ name: name.trim(), fieldNames: normalized, mode }, fieldDraft?.id);
          globalMessage.ok(fieldDraft?.id ? "保存" : "添加");
        }}
      >
        <Form.Item label="字段" field="name" rules={[{ required: true, match: /\S/, message: "请输入字段" }]}>
          <Input placeholder="如：家庭住址" maxLength={20} showWordLimit />
        </Form.Item>
        <Form.Item
          label="识别的字段名"
          field="fieldNames"
          rules={[{ required: true, match: /[^\s,，]/, message: "请输入字段名" }]}
          extra={<span className={FORM_FIELD_EXTRA_CLASS}>填数据库里的列名，多个用逗号分开。</span>}
        >
          <Input placeholder="如：address, home_addr" />
        </Form.Item>
        <Form.Item label="处理方式" field="mode">
          <OptionCards options={MASK_CARDS} ariaLabel="处理方式" />
        </Form.Item>
      </FormDrawer>
    </div>
  );
}
