"use client";

import { useState } from "react";
import { Button, Form, Input, InputTag, Link as ArcoLink, Modal, Tag } from "@arco-design/web-react";
import { IconPlus } from "@arco-design/web-react/icon";
import { DataTable } from "@/components/agentos/shared/data-table";
import { FormDrawer } from "@/components/agentos/shared/form-drawer";
import { TableEllipsisCell } from "@/components/aiux/components/TableEllipsisCell";
import { globalMessage } from "@/components/aiux/patterns/globalMessage";
import { CURRENT_USER } from "@/lib/agentos/agent-store";
import { addKnowledgeTag, removeKnowledgeTag, updateKnowledgeTag, useKnowledgeTags, type KnowledgeTag, type KnowledgeTagInput } from "@/lib/mock/agentos/tags";

/** 给文档打的标签，检索时可以按它过滤。 */
export function TagList() {
  const tags = useKnowledgeTags();
  const [form] = Form.useForm<KnowledgeTagInput>();
  const [editing, setEditing] = useState<KnowledgeTag | "new">();
  const record = editing === "new" ? undefined : editing;

  const remove = (tag: KnowledgeTag) =>
    Modal.confirm({
      title: `确定要删除「${tag.name}」吗？`,
      content: "删除后不能恢复，已经打在文档上的这个标签会一起去掉。",
      okText: "删除",
      okButtonProps: { status: "danger" },
      cancelText: "取消",
      onOk: () => {
        removeKnowledgeTag(tag.id);
        globalMessage.ok("删除");
      },
    });

  return (
    <>
      <DataTable
        rows={tags}
        rowKey={(tag) => tag.id}
        searchPlaceholder="搜索标签或标签值"
        searchText={(tag) => `${tag.name} ${tag.values.join(" ")}`}
        scrollX={1000}
        actions={
          <Button type="primary" icon={<IconPlus />} onClick={() => setEditing("new")}>
            创建标签
          </Button>
        }
        columns={[
          { title: "标签", dataIndex: "name", width: 140 },
          {
            title: "标签值",
            width: 320,
            render: (_, tag) => (
              <span className="flex flex-wrap gap-1">
                {tag.values.map((value) => (
                  <Tag key={value} bordered={false}>
                    {value}
                  </Tag>
                ))}
              </span>
            ),
          },
          { title: "描述", width: 200, render: (_, tag) => <TableEllipsisCell tooltip={tag.description}>{tag.description || "—"}</TableEllipsisCell> },
          { title: "创建人", dataIndex: "creator", width: 90 },
          { title: "创建时间", dataIndex: "createdAt", width: 160 },
          {
            title: "操作",
            width: 110,
            fixed: "right",
            render: (_, tag) => (
              <span className="service-manage-actions inline-flex items-center gap-3">
                <ArcoLink onClick={() => setEditing(tag)}>编辑</ArcoLink>
                <ArcoLink status="error" onClick={() => remove(tag)}>
                  删除
                </ArcoLink>
              </span>
            ),
          },
        ]}
      />
      <FormDrawer<KnowledgeTagInput>
        title={record ? "编辑标签" : "创建标签"}
        visible={Boolean(editing)}
        form={form}
        initialValues={record ?? { name: "", values: [], description: "" }}
        onClose={() => setEditing(undefined)}
        onSubmit={(values) => {
          const input = { name: values.name.trim(), values: values.values, description: values.description?.trim() ?? "" };
          if (record) updateKnowledgeTag(record.id, input);
          else addKnowledgeTag(input, CURRENT_USER);
          globalMessage.ok(record ? "保存" : "创建");
        }}
      >
        <Form.Item
          label="标签"
          field="name"
          rules={[
            { required: true, message: "请输入标签" },
            { validator: (value: string | undefined, callback) => callback(tags.some((tag) => tag.id !== record?.id && tag.name === value?.trim()) ? "已经有同名的标签" : undefined) },
          ]}
        >
          <Input placeholder="例如：文档类型" maxLength={20} showWordLimit />
        </Form.Item>
        <Form.Item label="标签值" field="values" extra="输入后按 Enter 添加，可以加多个" rules={[{ required: true, type: "array", minLength: 1, message: "请至少添加一个标签值" }]}>
          <InputTag allowClear saveOnBlur dragToSort placeholder="例如：制度" validate={(value, values) => Boolean(value.trim()) && !(values ?? []).includes(value)} />
        </Form.Item>
        <Form.Item label="描述" field="description">
          <Input.TextArea maxLength={100} showWordLimit autoSize={{ minRows: 2, maxRows: 4 }} />
        </Form.Item>
      </FormDrawer>
    </>
  );
}
