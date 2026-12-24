"use client";

import { useState } from "react";
import { Button, Form, Grid, Input, InputNumber, Select } from "@arco-design/web-react";
import { CredentialSelect } from "@/components/agentos/shared/credential-select";
import { FormDrawer } from "@/components/agentos/shared/form-drawer";
import { FORM_DRAWER_GRID_ROW_GUTTER } from "@/components/aiux/patterns/formPageLayout";
import { globalMessage } from "@/components/aiux/patterns/globalMessage";
import {
  DATABASE_TYPES,
  defaultPort,
  type DatabaseConnection,
  type DatabaseInput,
  type DatabaseType,
} from "@/lib/mock/agentos/databases";

const CREATE_VALUES: DatabaseInput = {
  name: "",
  description: "",
  type: "postgresql",
  host: "",
  port: 5432,
  databaseName: "",
  credentialId: "",
};

function toValues(record?: DatabaseConnection | null): DatabaseInput {
  if (!record) return CREATE_VALUES;
  return {
    name: record.name,
    description: record.description,
    type: record.type,
    host: record.host,
    port: record.port,
    databaseName: record.databaseName,
    credentialId: record.credentialId,
  };
}

export function DatabaseDrawer({
  visible,
  record,
  onClose,
  onSubmit,
}: {
  visible: boolean;
  record?: DatabaseConnection | null;
  onClose: () => void;
  onSubmit: (input: DatabaseInput) => void;
}) {
  const [form] = Form.useForm<DatabaseInput>();
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<string | null>(null);

  const runTest = async () => {
    try {
      await form.validate(["host", "port", "databaseName", "credentialId"]);
    } catch {
      return;
    }
    setTesting(true);
    setTestResult(null);
    window.setTimeout(() => {
      setTesting(false);
      setTestResult("连接成功，耗时 164 毫秒");
      globalMessage.ok("测试");
    }, 600);
  };

  return (
    <FormDrawer<DatabaseInput>
      title={record ? "编辑数据库" : "添加数据库"}
      visible={visible}
      form={form}
      initialValues={toValues(record)}
      extraActions={
        <Button type="secondary" loading={testing} onClick={() => void runTest()}>
          测试连接
        </Button>
      }
      onClose={() => {
        setTesting(false);
        setTestResult(null);
        onClose();
      }}
      onSubmit={onSubmit}
    >
      <Form.Item label="名称" field="name" rules={[{ required: true, message: "请输入名称" }]}>
        <Input placeholder="例如：运维工单库" />
      </Form.Item>
      <Form.Item label="描述" field="description">
        <Input.TextArea placeholder="说明这个库给哪些查询使用" autoSize={{ minRows: 2, maxRows: 4 }} />
      </Form.Item>
      <Form.Item label="类型" field="type" rules={[{ required: true, message: "请选择类型" }]}>
        <Select
          onChange={(type: DatabaseType) => {
            form.setFieldValue("port", defaultPort(type));
          }}
        >
          {DATABASE_TYPES.map((item) => (
            <Select.Option key={item.value} value={item.value}>
              {item.label}
            </Select.Option>
          ))}
        </Select>
      </Form.Item>
      <Grid.Row gutter={FORM_DRAWER_GRID_ROW_GUTTER}>
        <Grid.Col span={16}>
          <Form.Item label="主机" field="host" rules={[{ required: true, message: "请输入主机" }]}>
            <Input placeholder="例如：pg-ops.internal" />
          </Form.Item>
        </Grid.Col>
        <Grid.Col span={8}>
          <Form.Item label="端口" field="port" rules={[{ required: true, message: "请输入端口" }]}>
            <InputNumber min={1} max={65535} className="w-full" />
          </Form.Item>
        </Grid.Col>
      </Grid.Row>
      <Form.Item label="数据库名" field="databaseName" rules={[{ required: true, message: "请输入数据库名" }]}>
        <Input placeholder="例如：ops_ticket" />
      </Form.Item>
      <Form.Item
        label="账号密码"
        field="credentialId"
        extra="从“安全策略”的凭证里选择，不在这里填写密码"
        rules={[{ required: true, message: "请选择凭证" }]}
      >
        <CredentialSelect usage="database" defaults={{ name: "数据库账号", envKey: "DB_PASSWORD" }} />
      </Form.Item>
      {testResult ? (
        <p className="text-[14px] leading-[22px] text-[color:var(--color-text-2)]">{testResult}</p>
      ) : null}
    </FormDrawer>
  );
}
