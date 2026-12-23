"use client";

import { useState } from "react";
import { Button, Form, Input, Select } from "@arco-design/web-react";
import { FormDrawer } from "@/components/agentos/shared/form-drawer";
import { globalMessage } from "@/components/aiux/patterns/globalMessage";
import {
  CREDENTIAL_USAGE_LABEL,
  useCredentialVault,
  validateEnvKey,
  type CredentialUsage,
} from "@/lib/mock/credential-vault";

export interface NewCredentialValues {
  name: string;
  envKey: string;
  secret: string;
  allowedDomain: string;
}

export interface CredentialDefaults {
  name?: string;
  envKey?: string;
  allowedDomain?: string;
}

/** 填一份凭证要的几项。空间凭证和个人凭证共用。 */
export function CredentialFormItems() {
  return (
    <>
      <Form.Item label="名称" field="name" rules={[{ required: true, message: "请输入名称" }]}>
        <Input placeholder="例如：OpenWeather 公共天气凭证" />
      </Form.Item>
      <Form.Item
        label="变量名"
        field="envKey"
        extra="技能和脚本用这个名字读取，只能用大写字母、数字和下划线"
        rules={[
          { required: true, message: "请输入变量名" },
          {
            validator: (value, callback) => {
              const error = value ? validateEnvKey(value) : null;
              callback(error ?? undefined);
            },
          },
        ]}
      >
        <Input placeholder="例如：OPENWEATHER_API_KEY" />
      </Form.Item>
      <Form.Item label="密钥" field="secret" rules={[{ required: true, message: "请输入密钥" }]}>
        <Input.Password placeholder="保存后不再显示原文" autoComplete="new-password" />
      </Form.Item>
      <Form.Item label="允许访问的域名" field="allowedDomain" rules={[{ required: true, message: "请输入域名" }]}>
        <Input placeholder="例如：api.openweathermap.org" />
      </Form.Item>
    </>
  );
}

/** 新建一份凭证。密钥只在这里填，保存后只显示掩码。 */
export function CreateCredentialDrawer({
  visible,
  defaults,
  usage = "skill",
  usedFor = CREDENTIAL_USAGE_LABEL[usage],
  onClose,
  onCreated,
}: {
  visible: boolean;
  defaults?: CredentialDefaults;
  usage?: CredentialUsage;
  /** 使用方的名称，如技能名 */
  usedFor?: string;
  onClose: () => void;
  onCreated: (credentialId: string) => void;
}) {
  const { addCredential } = useCredentialVault();
  const [form] = Form.useForm<NewCredentialValues>();

  return (
    <FormDrawer<NewCredentialValues>
      title="新建凭证"
      visible={visible}
      form={form}
      initialValues={{ name: "", envKey: "", secret: "", allowedDomain: "", ...defaults }}
      onClose={onClose}
      onSubmit={(values) => {
        const result = addCredential({
          name: values.name,
          serviceName: values.name,
          usage,
          skillName: usedFor,
          description: "",
          allowedDomain: values.allowedDomain,
          scope: "workspace_public",
          boundClawIds: [],
          fields: [{ envKey: values.envKey, label: values.envKey, sensitive: true, rawValue: values.secret }],
        });
        if (!result.ok || !result.item) {
          globalMessage.fail("创建");
          return;
        }
        globalMessage.ok("创建");
        onCreated(result.item.id);
      }}
    >
      <CredentialFormItems />
    </FormDrawer>
  );
}

/** 从凭证管理里选一份凭证，也可以当场新建。只列出同一用途的凭证。可以当表单控件用。 */
export function CredentialSelect({
  value,
  onChange,
  usage = "skill",
  usedFor,
  defaults,
  placeholder = "请选择凭证",
}: {
  value?: string;
  onChange?: (credentialId: string | undefined) => void;
  usage?: CredentialUsage;
  usedFor?: string;
  defaults?: CredentialDefaults;
  placeholder?: string;
}) {
  const { credentials } = useCredentialVault();
  const [creating, setCreating] = useState(false);

  return (
    <div className="flex items-center gap-2">
      <Select value={value} onChange={onChange} placeholder={placeholder} allowClear className="min-w-0 flex-1">
        {credentials
          .filter((credential) => credential.status === "enabled" && (credential.usage ?? "skill") === usage)
          .map((credential) => (
            <Select.Option key={credential.id} value={credential.id}>
              {credential.name}
              <span className="ml-2 text-[12px] text-[color:var(--color-text-3)]">
                {credential.fields.map((field) => field.envKey).join("、")}
              </span>
            </Select.Option>
          ))}
      </Select>
      <Button type="secondary" onClick={() => setCreating(true)}>
        新建凭证
      </Button>
      <CreateCredentialDrawer
        visible={creating}
        defaults={defaults}
        usage={usage}
        usedFor={usedFor}
        onClose={() => setCreating(false)}
        onCreated={(id) => onChange?.(id)}
      />
    </div>
  );
}
