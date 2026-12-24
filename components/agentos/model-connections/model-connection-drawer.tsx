"use client";

import { useState } from "react";
import { Button, Collapse, Form, Input, InputNumber, Select, Switch } from "@arco-design/web-react";
import { IconDelete, IconPlus } from "@arco-design/web-react/icon";
import { CredentialSelect } from "@/components/agentos/shared/credential-select";
import { FormDrawer } from "@/components/agentos/shared/form-drawer";
import { FORM_DRAWER_WIDTH_MD } from "@/components/aiux/patterns/formPageLayout";
import { globalMessage } from "@/components/aiux/patterns/globalMessage";
import {
  findModelProvider,
  MODEL_KIND_LABEL,
  MODEL_PROVIDERS,
  testDurationMs,
  type ModelConnection,
  type ModelConnectionInput,
  type ModelKind,
} from "@/lib/mock/agentos/model-connections";

interface DrawerValues {
  name: string;
  providerId: string;
  baseUrl: string;
  credentialId: string;
  models: { modelId: string; kind: ModelKind }[];
  toolCalling: boolean;
  imageInput: boolean;
  inputLimit?: number;
  outputLimit?: number;
  timeoutSec: number;
}

const CREATE_VALUES: DrawerValues = {
  name: "",
  providerId: MODEL_PROVIDERS[0].id,
  baseUrl: MODEL_PROVIDERS[0].baseUrl,
  credentialId: "",
  models: [{ modelId: "", kind: "chat" }],
  toolCalling: true,
  imageInput: false,
  timeoutSec: 60,
};

function toValues(record?: ModelConnection | null): DrawerValues {
  if (!record) return CREATE_VALUES;
  return {
    name: record.name,
    providerId: record.providerId,
    baseUrl: record.baseUrl,
    credentialId: record.credentialId,
    models: record.models.map((item) => ({ ...item })),
    toolCalling: record.toolCalling,
    imageInput: record.imageInput,
    inputLimit: record.inputLimit,
    outputLimit: record.outputLimit,
    timeoutSec: record.timeoutSec,
  };
}

function toInput(values: DrawerValues): ModelConnectionInput {
  return {
    name: values.name.trim(),
    providerId: values.providerId,
    baseUrl: values.baseUrl.trim(),
    credentialId: values.credentialId,
    models: values.models
      .filter((item) => item.modelId.trim())
      .map((item) => ({ modelId: item.modelId.trim(), kind: item.kind })),
    toolCalling: values.toolCalling,
    imageInput: values.imageInput,
    inputLimit: values.inputLimit,
    outputLimit: values.outputLimit,
    timeoutSec: values.timeoutSec,
  };
}

export function ModelConnectionDrawer({
  visible,
  record,
  onClose,
  onSubmit,
}: {
  visible: boolean;
  record?: ModelConnection | null;
  onClose: () => void;
  onSubmit: (input: ModelConnectionInput) => void;
}) {
  const [form] = Form.useForm<DrawerValues>();
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<string | null>(null);
  const initialValues = toValues(record);

  const close = () => {
    setTesting(false);
    setTestResult(null);
    onClose();
  };

  const runTest = async () => {
    try {
      await form.validate(["baseUrl", "credentialId", "models"]);
    } catch {
      return;
    }
    setTesting(true);
    setTestResult(null);
    const id = record?.id ?? "mc-draft";
    window.setTimeout(() => {
      const failed = record?.status === "failed";
      setTesting(false);
      if (failed) {
        setTestResult(record.failReason ?? "连接未通过");
        return;
      }
      setTestResult(`连接成功，耗时 ${testDurationMs(id)} 毫秒`);
    }, 600);
  };

  return (
    <FormDrawer<DrawerValues>
      title={record ? "编辑模型服务" : "接入模型"}
      visible={visible}
      form={form}
      initialValues={initialValues}
      width={FORM_DRAWER_WIDTH_MD}
      extraActions={
        <Button type="secondary" loading={testing} onClick={() => void runTest()}>
          测试连接
        </Button>
      }
      onClose={close}
      onSubmit={(values) => {
        const input = toInput(values);
        if (input.models.length === 0) {
          globalMessage.fail(record ? "保存" : "创建");
          return;
        }
        onSubmit(input);
      }}
    >
      <Form.Item label="名称" field="name" rules={[{ required: true, message: "请输入名称" }]}>
        <Input placeholder="例如：通义对话服务" />
      </Form.Item>
      <Form.Item label="服务商" field="providerId" rules={[{ required: true, message: "请选择服务商" }]}>
        <Select
          placeholder="请选择服务商"
          onChange={(providerId: string) => {
            const provider = findModelProvider(providerId);
            if (provider) form.setFieldValue("baseUrl", provider.baseUrl);
          }}
        >
          {MODEL_PROVIDERS.map((provider) => (
            <Select.Option key={provider.id} value={provider.id}>
              {provider.name}
            </Select.Option>
          ))}
        </Select>
      </Form.Item>
      <Form.Item
        label="Base URL"
        field="baseUrl"
        extra="选择服务商后会自动填入，可以改成实际地址"
        rules={[{ required: true, message: "请输入 Base URL" }]}
      >
        <Input placeholder="https://api.example.com/v1" />
      </Form.Item>
      <Form.Item label="凭证" field="credentialId" rules={[{ required: true, message: "请选择凭证" }]}>
        <CredentialSelect usage="model" defaults={{ name: "模型服务凭证", envKey: "MODEL_API_KEY" }} />
      </Form.Item>
      <Form.Item label="模型" required>
        <Form.List field="models">
          {(fields, { add, remove }) => (
            <div className="flex flex-col gap-2">
              {fields.map((item, index) => (
                <div key={item.key} className="flex items-start gap-2">
                  <Form.Item
                    field={`${item.field}.modelId`}
                    rules={[{ required: true, message: "请输入模型 ID" }]}
                    className="mb-0 min-w-0 flex-1"
                  >
                    <Input placeholder="例如：qwen4-35b-a3b" />
                  </Form.Item>
                  <Form.Item field={`${item.field}.kind`} className="mb-0 w-[120px] shrink-0">
                    <Select>
                      {(Object.keys(MODEL_KIND_LABEL) as ModelKind[]).map((kind) => (
                        <Select.Option key={kind} value={kind}>
                          {MODEL_KIND_LABEL[kind]}
                        </Select.Option>
                      ))}
                    </Select>
                  </Form.Item>
                  <Button
                    type="text"
                    icon={<IconDelete />}
                    aria-label="删除模型"
                    disabled={fields.length === 1}
                    onClick={() => remove(index)}
                  />
                </div>
              ))}
              <Button type="secondary" icon={<IconPlus />} onClick={() => add({ modelId: "", kind: "chat" })}>
                添加模型
              </Button>
            </div>
          )}
        </Form.List>
      </Form.Item>
      {testResult ? (
        <p className="mb-4 text-[14px] leading-[22px] text-[color:var(--color-text-2)]">{testResult}</p>
      ) : null}
      <Collapse bordered={false} defaultActiveKey={[]}>
        <Collapse.Item header="高级设置" name="advanced">
          <Form.Item label="支持工具调用" field="toolCalling" triggerPropName="checked">
            <Switch />
          </Form.Item>
          <Form.Item label="支持图片输入" field="imageInput" triggerPropName="checked">
            <Switch />
          </Form.Item>
          <Form.Item label="输入上限" field="inputLimit">
            <InputNumber min={1} placeholder="Token 数" className="w-full" />
          </Form.Item>
          <Form.Item label="输出上限" field="outputLimit">
            <InputNumber min={1} placeholder="Token 数" className="w-full" />
          </Form.Item>
          <Form.Item label="超时" field="timeoutSec" rules={[{ required: true, message: "请输入超时秒数" }]}>
            <InputNumber min={1} suffix="秒" className="w-full" />
          </Form.Item>
        </Collapse.Item>
      </Collapse>
    </FormDrawer>
  );
}
