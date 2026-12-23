"use client";

import { Form, Input, InputNumber } from "@arco-design/web-react";
import { ScopeEditor } from "@/components/agentos/resource-gateway/scope-editor";
import { FormDrawer } from "@/components/agentos/shared/form-drawer";
import {
  DEFAULT_GATEWAY_RATE,
  EMPTY_GATEWAY_SCOPES,
  findIncompleteScope,
  gatewayResourceKindLabel,
  type GatewayScopes,
} from "@/lib/mock/agentos/resource-gateway";

export interface CreateKeyValues {
  name: string;
  scopes: GatewayScopes;
  ratePerMinute: number;
}

const INITIAL_VALUES: CreateKeyValues = { name: "", scopes: EMPTY_GATEWAY_SCOPES, ratePerMinute: DEFAULT_GATEWAY_RATE };

export function CreateKeyDrawer({
  visible,
  existingNames,
  onClose,
  onSubmit,
}: {
  visible: boolean;
  existingNames: string[];
  onClose: () => void;
  onSubmit: (values: CreateKeyValues) => void;
}) {
  const [form] = Form.useForm<CreateKeyValues>();

  return (
    <FormDrawer<CreateKeyValues>
      title="创建 Key"
      visible={visible}
      form={form}
      initialValues={INITIAL_VALUES}
      okText="创建"
      onClose={onClose}
      onSubmit={(values) => onSubmit({ ...values, name: values.name.trim() })}
    >
      <Form.Item
        label="名称"
        field="name"
        extra="写清楚给谁用，如“雷艳艳的 Claude Code”“经营报表”。每个人、每个系统各用一个。"
        rules={[
          {
            required: true,
            validator: (value: string | undefined, callback) => {
              const name = value?.trim();
              if (!name) callback("请输入名称");
              else if (existingNames.includes(name)) callback("已经有同名的 Key");
              else callback();
            },
          },
        ]}
      >
        <Input placeholder="请输入名称" maxLength={50} showWordLimit />
      </Form.Item>
      <Form.Item
        label="能用哪些资源"
        field="scopes"
        rules={[
          {
            validator: (value: GatewayScopes | undefined, callback) => {
              const missing = value && findIncompleteScope(value);
              callback(missing ? `请勾选要开放的${gatewayResourceKindLabel(missing)}` : undefined);
            },
          },
        ]}
      >
        <ScopeEditor />
      </Form.Item>
      <Form.Item label="每分钟最多请求数" field="ratePerMinute" rules={[{ required: true, message: "请输入请求数" }]}>
        <InputNumber min={1} max={10000} precision={0} style={{ width: 200 }} />
      </Form.Item>
    </FormDrawer>
  );
}
