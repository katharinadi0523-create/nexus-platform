"use client";

import { useState } from "react";
import { Button, Form, Link as ArcoLink, Modal, type TableColumnProps } from "@arco-design/web-react";
import { CredentialFormItems, type NewCredentialValues } from "@/components/agentos/shared/credential-select";
import { DataTable } from "@/components/agentos/shared/data-table";
import { FormDrawer } from "@/components/agentos/shared/form-drawer";
import { globalMessage } from "@/components/aiux/patterns/globalMessage";
import { addMyCredential, removeMyCredential, useMyCredentials, type MyCredential } from "@/lib/agentos/my-credentials";
import { SettingsSectionLayout } from "./settings-section";

const EMPTY: NewCredentialValues = { name: "", envKey: "", secret: "", allowedDomain: "" };

/** 设置 · 我的凭证。 */
export function CredentialsSection() {
  const credentials = useMyCredentials();
  const [adding, setAdding] = useState(false);
  const [form] = Form.useForm<NewCredentialValues>();

  const columns: TableColumnProps<MyCredential>[] = [
    { title: "名称", dataIndex: "name", width: 200 },
    { title: "变量名", dataIndex: "envKey", width: 210, render: (value: string) => <code className="font-mono text-[13px]">{value}</code> },
    { title: "密钥", dataIndex: "maskedPreview", width: 140, render: (value: string) => <span className="font-mono text-[13px]">{value}</span> },
    { title: "允许访问", dataIndex: "allowedDomain", width: 200 },
    {
      title: "操作",
      dataIndex: "id",
      width: 80,
      render: (id: string, row) => (
        <ArcoLink
          onClick={() =>
            Modal.confirm({
              title: "删除凭证",
              content: row.usedBy.length ? `技能 ${row.usedBy.join("、")} 正在用它，删除后会运行失败。` : `删除“${row.name}”后不能恢复。`,
              okText: "删除",
              onOk: () => {
                removeMyCredential(id);
                globalMessage.ok("删除");
              },
            })
          }
        >
          删除
        </ArcoLink>
      ),
    },
  ];

  return (
    <SettingsSectionLayout
      title="我的凭证"
      description="只给你自己的 Claw 用。技能要用到密钥、发布方又没带时，在这里填你自己的。"
      extra={
        <Button type="primary" onClick={() => setAdding(true)}>
          新建凭证
        </Button>
      }
    >
      <DataTable rows={credentials} columns={columns} rowKey={(row) => row.id} scrollX={830} />
      <FormDrawer<NewCredentialValues>
        title="新建凭证"
        visible={adding}
        form={form}
        initialValues={EMPTY}
        onClose={() => setAdding(false)}
        onSubmit={(values) => {
          addMyCredential(values);
          globalMessage.ok("创建");
        }}
      >
        <CredentialFormItems />
      </FormDrawer>
    </SettingsSectionLayout>
  );
}
