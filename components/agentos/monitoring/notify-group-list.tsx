"use client";

import { useState } from "react";
import { Button, Checkbox, Form, Input, InputNumber, Link as ArcoLink, Modal, Select } from "@arco-design/web-react";
import { IconPlus } from "@arco-design/web-react/icon";
import { DataTable } from "@/components/agentos/shared/data-table";
import { FormDrawer } from "@/components/agentos/shared/form-drawer";
import { globalMessage } from "@/components/aiux/patterns/globalMessage";
import {
  CHANNEL_LABEL,
  HOURS_LABEL,
  PEOPLE,
  removeGroup,
  saveGroup,
  useMonitoring,
  type NotifyChannel,
  type NotifyGroup,
  type NotifyGroupInput,
} from "@/lib/mock/agentos/monitoring";

const EMPTY: NotifyGroupInput = { name: "", members: [], channels: ["inbox"], hours: "always", escalateMinutes: 15 };

export function NotifyGroupList() {
  const { groups, rules } = useMonitoring();
  const [form] = Form.useForm<NotifyGroupInput>();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<NotifyGroup>();

  const usedBy = (group: NotifyGroup) => rules.filter((rule) => rule.groupId === group.id);
  const openDrawer = (group?: NotifyGroup) => {
    setEditing(group);
    setOpen(true);
  };

  const confirmRemove = (group: NotifyGroup) => {
    const names = usedBy(group).map((rule) => rule.name);
    if (names.length > 0) {
      Modal.info({ title: `「${group.name}」还不能删除`, content: `这些规则在用它：${names.join("、")}。先给它们换一个通知对象。` });
      return;
    }
    Modal.confirm({
      title: `确定要删除「${group.name}」吗？`,
      content: "删除后不可恢复。",
      okText: "确定",
      cancelText: "取消",
      onOk: () => {
        removeGroup(group.id);
        globalMessage.ok("删除");
      },
    });
  };

  return (
    <>
      <p className="mb-4 text-[14px] leading-[22px] text-[color:var(--color-text-3)]">
        规则只选通知对象。人员变动时改这里，不用逐条改规则。
      </p>
      <DataTable
        rows={groups}
        rowKey={(group) => group.id}
        searchPlaceholder="搜索名称或成员"
        searchText={(group) => `${group.name} ${group.members.join(" ")}`}
        scrollX={1130}
        actions={
          <Button type="primary" icon={<IconPlus />} onClick={() => openDrawer()}>
            创建通知对象
          </Button>
        }
        columns={[
          { title: "名称", width: 140, dataIndex: "name" },
          { title: "成员", width: 150, render: (_, group) => group.members.join("、") },
          {
            title: "渠道",
            width: 170,
            render: (_, group) => group.channels.map((channel) => CHANNEL_LABEL[channel]).join("、"),
          },
          { title: "生效时间", width: 170, render: (_, group) => HOURS_LABEL[group.hours] },
          {
            title: "没人认领时",
            width: 220,
            render: (_, group) => (group.escalateMinutes > 0 ? `${group.escalateMinutes} 分钟后通知${group.escalateTo}` : "不升级"),
          },
          { title: "使用的规则", width: 100, render: (_, group) => usedBy(group).length },
          {
            title: "操作",
            width: 180,
            fixed: "right",
            render: (_, group) => (
              <span className="service-manage-actions inline-flex items-center gap-3">
                <ArcoLink onClick={() => globalMessage.ok("发送")}>发送测试</ArcoLink>
                <ArcoLink onClick={() => openDrawer(group)}>编辑</ArcoLink>
                <ArcoLink status="error" onClick={() => confirmRemove(group)}>
                  删除
                </ArcoLink>
              </span>
            ),
          },
        ]}
      />
      <FormDrawer<NotifyGroupInput>
        title={editing ? "编辑通知对象" : "创建通知对象"}
        visible={open}
        form={form}
        initialValues={editing ?? EMPTY}
        onClose={() => setOpen(false)}
        onSubmit={(values) => {
          saveGroup({ ...values, name: values.name.trim(), escalateTo: values.escalateMinutes > 0 ? values.escalateTo : undefined }, editing?.id);
          globalMessage.ok(editing ? "保存" : "创建");
        }}
      >
        <Form.Item label="名称" field="name" rules={[{ required: true, message: "请输入名称" }]}>
          <Input placeholder="例如：智能体值班组" maxLength={20} showWordLimit />
        </Form.Item>
        <Form.Item label="成员" field="members" rules={[{ required: true, type: "array", minLength: 1, message: "请选择成员" }]}>
          <Select mode="multiple" placeholder="请选择成员" options={PEOPLE} />
        </Form.Item>
        <Form.Item label="渠道" field="channels" rules={[{ required: true, type: "array", minLength: 1, message: "请选择渠道" }]}>
          <Checkbox.Group
            options={(Object.keys(CHANNEL_LABEL) as NotifyChannel[]).map((value) => ({ value, label: CHANNEL_LABEL[value] }))}
          />
        </Form.Item>
        <Form.Item label="生效时间" field="hours" extra="不在这个时间里触发的告警，到时间后再通知">
          <Select options={Object.entries(HOURS_LABEL).map(([value, label]) => ({ value, label }))} />
        </Form.Item>
        <Form.Item label="多久没人认领就升级" field="escalateMinutes" extra="填 0 表示不升级" rules={[{ required: true, message: "请输入时间" }]}>
          <InputNumber min={0} max={240} precision={0} suffix="分钟" />
        </Form.Item>
        <Form.Item noStyle shouldUpdate={(previous, current) => previous.escalateMinutes !== current.escalateMinutes}>
          {(values: Partial<NotifyGroupInput>) =>
            (values.escalateMinutes ?? 0) > 0 ? (
              <Form.Item label="升级通知谁" field="escalateTo" rules={[{ required: true, message: "请选择人员" }]}>
                <Select placeholder="请选择人员" options={PEOPLE} />
              </Form.Item>
            ) : null
          }
        </Form.Item>
      </FormDrawer>
    </>
  );
}
