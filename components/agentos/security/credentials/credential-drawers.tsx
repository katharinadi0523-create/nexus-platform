"use client";

import { useState } from "react";
import { Button, Checkbox, Form, Input, Radio, Select } from "@arco-design/web-react";
import { IconDelete, IconPlus } from "@arco-design/web-react/icon";
import { FormDrawer } from "@/components/agentos/shared/form-drawer";
import { FORM_FIELD_EXTRA_CLASS } from "@/components/aiux/patterns/formPageLayout";
import { globalMessage } from "@/components/aiux/patterns/globalMessage";
import { clawHubList } from "@/lib/mock/claw-hub-next";
import {
  SKILL_CREDENTIAL_TEMPLATES,
  validateEnvKey,
  type CredentialScope,
  type CredentialUsage,
  type ServiceCredentialItem,
} from "@/lib/mock/credential-vault";
import type { CredentialVault } from "./credential-list";
import { CREDENTIAL_USAGE_TEXT } from "./credential-text";

const CUSTOM_TEMPLATE = "custom";

const TEMPLATE_OPTIONS = [
  { value: CUSTOM_TEMPLATE, label: "其他服务，自己填" },
  ...SKILL_CREDENTIAL_TEMPLATES.map((template) => ({ value: template.id, label: template.serviceName })),
];
const USAGE_OPTIONS = Object.entries(CREDENTIAL_USAGE_TEXT).map(([value, label]) => ({ value, label }));
const SCOPE_OPTIONS: { value: CredentialScope; label: string }[] = [
  { value: "workspace_public", label: "全空间可用" },
  { value: "claw_specific", label: "指定智能体" },
];
const CLAW_OPTIONS = clawHubList.map((claw) => ({ value: claw.id, label: claw.name }));

interface SecretField {
  envKey: string;
  label: string;
  sensitive: boolean;
  rawValue: string;
}

interface CreateFormValues {
  templateId: string;
  name: string;
  usage: CredentialUsage;
  skillName: string;
  serviceName: string;
  allowedDomain: string;
  scope: CredentialScope;
  boundClawIds: string[];
  fields: SecretField[];
}

const EMPTY_FIELD: SecretField = { envKey: "", label: "", sensitive: true, rawValue: "" };

const CREATE_VALUES: CreateFormValues = {
  templateId: CUSTOM_TEMPLATE,
  name: "",
  usage: "skill",
  skillName: "",
  serviceName: "",
  allowedDomain: "",
  scope: "workspace_public",
  boundClawIds: [],
  fields: [EMPTY_FIELD],
};

function ScopeFields({ scope }: { scope?: CredentialScope }) {
  return (
    <>
      <Form.Item label="可用范围" field="scope">
        <Radio.Group type="button" className="yb-radio-button-group" options={SCOPE_OPTIONS} />
      </Form.Item>
      {scope === "claw_specific" ? (
        <Form.Item
          label="智能体"
          field="boundClawIds"
          rules={[{ required: true, type: "array", minLength: 1, message: "请选择智能体" }]}
        >
          <Select mode="multiple" allowClear placeholder="请选择智能体" options={CLAW_OPTIONS} />
        </Form.Item>
      ) : null}
    </>
  );
}

export function CreateCredentialDrawer({
  visible,
  vault,
  onClose,
}: {
  visible: boolean;
  vault: CredentialVault;
  onClose: () => void;
}) {
  const [form] = Form.useForm<CreateFormValues>();
  const scope = Form.useWatch("scope", form) as CredentialScope | undefined;

  const applyTemplate = (templateId: string) => {
    const template = SKILL_CREDENTIAL_TEMPLATES.find((item) => item.id === templateId);
    form.clearFields();
    form.setFieldsValue(
      template
        ? {
            ...CREATE_VALUES,
            templateId,
            name: template.serviceName,
            skillName: template.skillDisplayName,
            serviceName: template.serviceName,
            allowedDomain: template.allowedDomain,
            scope: template.defaultScopeRecommendation,
            fields: template.fields.map(({ envKey, label, sensitive, defaultValue }) => ({
              envKey,
              label,
              sensitive,
              rawValue: defaultValue ?? "",
            })),
          }
        : CREATE_VALUES
    );
  };

  return (
    <FormDrawer<CreateFormValues>
      title="创建凭证"
      visible={visible}
      form={form}
      initialValues={CREATE_VALUES}
      onClose={onClose}
      onSubmit={(values) => {
        const template = SKILL_CREDENTIAL_TEMPLATES.find((item) => item.id === values.templateId);
        const { ok, error } = vault.addCredential({
          ...values,
          templateId: template?.id,
          skillName: template && values.skillName === template.skillDisplayName ? template.skillName : values.skillName,
          boundClawIds: values.boundClawIds ?? [],
          description: "",
          fields: values.fields.map((field) => ({ ...field, label: field.label ?? "", sensitive: Boolean(field.sensitive) })),
        });
        if (!ok) {
          globalMessage.warning(error ?? "创建失败，请稍后重试");
          throw new Error(error);
        }
        globalMessage.ok("创建");
      }}
    >
      <Form.Item label="服务" field="templateId">
        <Select options={TEMPLATE_OPTIONS} onChange={applyTemplate} />
      </Form.Item>
      <Form.Item
        label="凭证名称"
        field="name"
        rules={[
          {
            required: true,
            validator: (value: string | undefined, callback) => {
              const name = value?.trim();
              if (!name) callback("请输入凭证名称");
              else if (vault.credentials.some((item) => item.name === name)) callback("已经有同名的凭证");
              else callback();
            },
          },
        ]}
      >
        <Input placeholder="请输入凭证名称" maxLength={50} showWordLimit />
      </Form.Item>
      <Form.Item label="用途" field="usage">
        <Radio.Group type="button" className="yb-radio-button-group" options={USAGE_OPTIONS} />
      </Form.Item>
      <Form.Item label="使用方" field="skillName" rules={[{ required: true, match: /\S/, message: "请输入使用方" }]}>
        <Input placeholder="如：通义对话服务" />
      </Form.Item>
      <Form.Item label="服务名称" field="serviceName">
        <Input placeholder="如：阿里云百炼" />
      </Form.Item>
      <Form.Item
        label="能访问的域名"
        field="allowedDomain"
        rules={[{ required: true, match: /^\s*(\*\.)?[\w-]+(\.[\w-]+)+\s*$/, message: "请输入域名，不带协议和路径" }]}
        extra={<span className={FORM_FIELD_EXTRA_CLASS}>凭证只会发到这个域名。</span>}
      >
        <Input placeholder="api.example.com" />
      </Form.Item>
      <Form.Item label="账号和密钥" required>
        <Form.List field="fields">
          {(items, { add, remove }) => (
            <div className="flex flex-col gap-3">
              {items.map((item, index) => (
                <div key={item.key} className="rounded-[4px] border border-[color:var(--yb-border-2)] px-4 pt-4">
                  <div className="grid grid-cols-2 gap-x-3">
                    <Form.Item label="名称" field={`${item.field}.label`}>
                      <Input placeholder="如：接口密钥" />
                    </Form.Item>
                    <Form.Item
                      label="变量名"
                      field={`${item.field}.envKey`}
                      rules={[
                        {
                          required: true,
                          validator: (value: string | undefined, callback) => {
                            const envKey = value?.trim() ?? "";
                            const all = (form.getFieldValue("fields") as SecretField[] | undefined) ?? [];
                            const repeated = all.filter((field) => field?.envKey?.trim() === envKey).length > 1;
                            callback(validateEnvKey(envKey) ?? (repeated ? "变量名重复了" : undefined));
                          },
                        },
                      ]}
                    >
                      <Input placeholder="API_KEY" />
                    </Form.Item>
                  </div>
                  <Form.Item
                    label="值"
                    field={`${item.field}.rawValue`}
                    rules={[{ required: true, match: /\S/, message: "请输入值" }]}
                  >
                    <Input.Password placeholder="保存后不能再查看" autoComplete="new-password" />
                  </Form.Item>
                  <div className="mb-3 flex items-center justify-between">
                    <Form.Item field={`${item.field}.sensitive`} triggerPropName="checked" noStyle>
                      <Checkbox>保存后隐藏</Checkbox>
                    </Form.Item>
                    {items.length > 1 ? (
                      <Button type="text" size="small" icon={<IconDelete />} aria-label="删除这一项" onClick={() => remove(index)} />
                    ) : null}
                  </div>
                </div>
              ))}
              <Button type="secondary" icon={<IconPlus />} className="self-start" onClick={() => add(EMPTY_FIELD)}>
                再加一项
              </Button>
            </div>
          )}
        </Form.List>
      </Form.Item>
      <ScopeFields scope={scope} />
    </FormDrawer>
  );
}

export function RotateCredentialDrawer({
  credential,
  vault,
  onClose,
}: {
  credential: ServiceCredentialItem | null;
  vault: CredentialVault;
  onClose: () => void;
}) {
  const [form] = Form.useForm<Record<string, string>>();
  const [error, setError] = useState<string>();
  const close = () => {
    setError(undefined);
    onClose();
  };

  return (
    <FormDrawer<Record<string, string>>
      key={credential?.id ?? "rotate"}
      title={credential ? `更换「${credential.name}」` : "更换凭证"}
      visible={Boolean(credential)}
      form={form}
      onClose={close}
      onSubmit={(values) => {
        if (!credential) return;
        const updates = Object.fromEntries(Object.entries(values).filter(([, value]) => value?.trim()));
        const result = vault.rotateCredentialValues(credential.id, updates);
        if (!result.ok) {
          setError("请至少填一项新的值");
          throw new Error(result.error);
        }
        globalMessage.ok("更换");
      }}
    >
      <p className="mb-4 text-[14px] leading-[22px] text-[color:var(--color-text-3)]">
        下一次请求开始用新的值。不填的项保持不变。
      </p>
      {credential?.fields.map((field) => (
        <Form.Item
          key={field.envKey}
          label={field.label}
          field={field.envKey}
          extra={<span className={FORM_FIELD_EXTRA_CLASS}>现在的值：{field.maskedPreview}</span>}
        >
          {field.sensitive ? (
            <Input.Password placeholder="请输入新的值" autoComplete="new-password" onChange={() => setError(undefined)} />
          ) : (
            <Input placeholder="请输入新的值" onChange={() => setError(undefined)} />
          )}
        </Form.Item>
      ))}
      {error ? (
        <p role="alert" className="text-[14px] leading-[22px] text-[color:rgb(var(--danger-6))]">
          {error}
        </p>
      ) : null}
    </FormDrawer>
  );
}

export function ScopeCredentialDrawer({
  credential,
  vault,
  onClose,
}: {
  credential: ServiceCredentialItem | null;
  vault: CredentialVault;
  onClose: () => void;
}) {
  const [form] = Form.useForm<{ scope: CredentialScope; boundClawIds: string[] }>();
  const scope = Form.useWatch("scope", form) as CredentialScope | undefined;

  return (
    <FormDrawer<{ scope: CredentialScope; boundClawIds: string[] }>
      key={credential?.id ?? "scope"}
      title={credential ? `设置「${credential.name}」的可用范围` : "设置可用范围"}
      visible={Boolean(credential)}
      form={form}
      initialValues={credential ? { scope: credential.scope, boundClawIds: credential.boundClawIds } : undefined}
      onClose={onClose}
      onSubmit={(values) => {
        if (!credential) return;
        vault.updateCredentialScope(credential.id, values.scope, values.boundClawIds ?? []);
        globalMessage.ok("保存");
      }}
    >
      <ScopeFields scope={scope ?? credential?.scope} />
    </FormDrawer>
  );
}
