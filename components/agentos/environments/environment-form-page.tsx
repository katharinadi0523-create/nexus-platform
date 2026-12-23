"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Button, Form, Grid, Input, InputNumber, InputTag, Select } from "@arco-design/web-react";
import { IconDelete, IconPlus } from "@arco-design/web-react/icon";
import { FormPage, FormSection } from "@/components/agentos/shared/form-page";
import { OptionCards } from "@/components/agentos/shared/option-cards";
import { PageHeader } from "@/components/agentos/shared/page-header";
import { PageLevelEmpty } from "@/components/aiux/components/PageLevelEmpty";
import { FORM_PAGE_ARCO_CLASS, FORM_PAGE_FORM_STYLE } from "@/components/aiux/patterns/formPageLayout";
import { globalMessage } from "@/components/aiux/patterns/globalMessage";
import {
  createEnvironment,
  createSelfHosted,
  DEFAULT_CONFIG,
  findUnpinnedPackage,
  latestReady,
  OUTBOUND_LABEL,
  saveEnvironment,
  SPECS,
  STORAGES,
  useEnvironmentState,
  type EnvironmentConfig,
  type EnvironmentRecord,
  type OutboundMode,
} from "@/lib/mock/agentos/environments";

const LIST_PATH = "/environments";

interface EnvironmentValues extends EnvironmentConfig {
  name: string;
  description: string;
  note: string;
  location: string;
  capacity: number;
}

const DOMAIN_PATTERN = /^(\*\.)?([a-z0-9-]+\.)+[a-z]{2,}$/i;

function domainRule(message: string) {
  return {
    validator: (value: string[] | undefined, callback: (error?: string) => void) => {
      const wrong = value?.find((domain) => !DOMAIN_PATTERN.test(domain));
      callback(wrong ? `${message}：${wrong}` : undefined);
    },
  };
}

function packageRule(separator: "==" | "@") {
  return {
    validator: (value: string | undefined, callback: (error?: string) => void) => {
      const wrong = findUnpinnedPackage(value ?? "", separator);
      callback(wrong ? `请写明版本：${wrong}` : undefined);
    },
  };
}

function toConfig(values: EnvironmentValues): EnvironmentConfig {
  return {
    imageId: values.imageId,
    spec: values.spec,
    storage: values.storage,
    pythonPackages: (values.pythonPackages ?? "").trim(),
    nodePackages: (values.nodePackages ?? "").trim(),
    buildScript: (values.buildScript ?? "").trim(),
    variables: values.variables ?? [],
    buildDomains: values.buildDomains ?? [],
    outbound: values.outbound,
    outboundDomains: values.outbound === "limited" ? (values.outboundDomains ?? []) : [],
    idleMinutes: values.idleMinutes,
    maxHours: values.maxHours,
  };
}

function VariableList() {
  return (
    <Form.List field="variables">
      {(fields, { add, remove }) => (
        <div className="flex flex-col gap-2">
          {fields.map((item, index) => (
            <div key={item.key} className="flex items-start gap-2">
              <Form.Item
                field={`${item.field}.key`}
                className="mb-0 min-w-0 flex-1"
                rules={[
                  { required: true, message: "请输入变量名" },
                  { match: /^[A-Z_][A-Z0-9_]*$/, message: "只能用大写字母、数字和下划线" },
                ]}
              >
                <Input placeholder="变量名，如 REPORT_LANG" />
              </Form.Item>
              <Form.Item
                field={`${item.field}.value`}
                className="mb-0 min-w-0 flex-1"
                rules={[{ required: true, message: "请输入值" }]}
              >
                <Input placeholder="值" />
              </Form.Item>
              <Button type="text" icon={<IconDelete />} aria-label="删除变量" onClick={() => remove(index)} />
            </div>
          ))}
          <Button type="secondary" className="self-start" icon={<IconPlus />} onClick={() => add({ key: "", value: "" })}>
            添加变量
          </Button>
        </div>
      )}
    </Form.List>
  );
}

/** 新建、复制和编辑共用。编辑只针对自定义环境，改了配置会产生新版本。 */
export function EnvironmentFormPage({ id }: { id?: string }) {
  const router = useRouter();
  const from = useSearchParams().get("from");
  const { environments, images } = useEnvironmentState();
  const [form] = Form.useForm<EnvironmentValues>();
  const [hosting, setHosting] = useState<"platform" | "self">("platform");

  const editing = id ? environments.find((env) => env.id === id) : undefined;
  const origin: EnvironmentRecord | undefined = editing ?? environments.find((env) => env.id === from);
  const selfHosted = !origin && hosting === "self";
  const backHref = editing ? `${LIST_PATH}/${editing.id}` : LIST_PATH;

  if (id && editing?.source !== "custom") {
    return (
      <div className="flex h-full flex-col bg-[color:var(--color-bg-2)]">
        <PageHeader title="编辑环境" backHref={LIST_PATH} />
        <PageLevelEmpty description={editing ? "这个环境不能修改，可以复制一份再改" : "没有找到这个环境，可能已经被删除"} />
      </div>
    );
  }

  const base = (editing ? editing.versions[0] : origin && (latestReady(origin) ?? origin.versions[0]))?.config ?? DEFAULT_CONFIG;

  const submit = async () => {
    let values: EnvironmentValues;
    try {
      values = await form.validate();
    } catch {
      return;
    }
    const name = values.name.trim();
    const description = (values.description ?? "").trim();
    if (selfHosted) {
      const created = createSelfHosted({ name, description, location: values.location.trim(), capacity: values.capacity });
      globalMessage.ok("创建");
      router.push(`${LIST_PATH}/${created}`);
      return;
    }
    if (editing) {
      const version = saveEnvironment(editing.id, { name, description, note: (values.note ?? "").trim(), config: toConfig(values) });
      globalMessage.ok("保存");
      router.push(`${LIST_PATH}/${editing.id}${version ? "?tab=versions" : ""}`);
      return;
    }
    const created = createEnvironment({ name, description, config: toConfig(values) });
    globalMessage.ok("创建");
    router.push(`${LIST_PATH}/${created}?tab=versions`);
  };

  return (
    <FormPage
      title={editing ? "编辑环境" : "创建环境"}
      backHref={backHref}
      okText={editing ? "保存" : "创建"}
      onOk={() => void submit()}
      onCancel={() => router.push(backHref)}
    >
      <Form<EnvironmentValues>
        form={form}
        layout="vertical"
        className={FORM_PAGE_ARCO_CLASS}
        style={FORM_PAGE_FORM_STYLE}
        requiredSymbol
        initialValues={{
          ...base,
          name: editing ? editing.name : origin ? `${origin.name} 副本` : "",
          description: origin?.description ?? "",
          note: "",
          location: "",
          capacity: 10,
        }}
      >
        {origin ? null : (
          <FormSection title="沙箱跑在哪里">
            <OptionCards
              ariaLabel="沙箱跑在哪里"
              columns={2}
              value={hosting}
              onChange={(value) => setHosting(value as "platform" | "self")}
              options={[
                { value: "platform", title: "平台", description: "平台按需启动和回收，不用自己准备机器" },
                { value: "self", title: "自己的集群", description: "智能体仍由平台调度，沙箱和文件留在你的内网" },
              ]}
            />
          </FormSection>
        )}
        <FormSection title="基本信息">
          <Form.Item label="名称" field="name" rules={[{ required: true, message: "请输入名称" }]}>
            <Input placeholder="例如：风控数据分析" maxLength={30} showWordLimit />
          </Form.Item>
          <Form.Item label="描述" field="description">
            <Input.TextArea placeholder="适合做什么、给谁用" autoSize={{ minRows: 2, maxRows: 4 }} />
          </Form.Item>
          {editing ? (
            <Form.Item label="这次改了什么" field="note" extra="配置有变化时会产生新版本，写在版本记录里">
              <Input placeholder="例如：新增特征计算依赖包" maxLength={50} showWordLimit />
            </Form.Item>
          ) : null}
        </FormSection>
        {selfHosted ? (
          <FormSection title="集群" description="创建后会给出一条命令，在集群里运行它就能连上平台。镜像、规格和出网由集群自己控制。">
            <Form.Item label="位置说明" field="location" rules={[{ required: true, message: "请输入位置说明" }]}>
              <Input placeholder="例如：实验室集群" maxLength={30} />
            </Form.Item>
            <Form.Item label="最多同时运行" field="capacity" rules={[{ required: true, message: "请输入数量" }]}>
              <InputNumber min={1} max={500} precision={0} suffix="个沙箱" />
            </Form.Item>
          </FormSection>
        ) : (
          <>
            <FormSection title="镜像和规格">
              <Form.Item
                label="镜像"
                field="imageId"
                extra="只能选检查和审批都通过的镜像"
                rules={[{ required: true, message: "请选择镜像" }]}
              >
                <Select placeholder="请选择镜像">
                  {images
                    .filter((image) => image.status === "ready")
                    .map((image) => (
                      <Select.Option key={image.id} value={image.id}>
                        {image.name}
                        <span className="ml-2 text-[12px] text-[color:var(--color-text-3)]">{image.software}</span>
                      </Select.Option>
                    ))}
                </Select>
              </Form.Item>
              <Grid.Row gutter={16}>
                <Grid.Col span={12}>
                  <Form.Item label="规格" field="spec" rules={[{ required: true }]}>
                    <Select options={SPECS} />
                  </Form.Item>
                </Grid.Col>
                <Grid.Col span={12}>
                  <Form.Item label="存储" field="storage" rules={[{ required: true }]}>
                    <Select options={STORAGES} />
                  </Form.Item>
                </Grid.Col>
              </Grid.Row>
            </FormSection>
            <FormSection title="构建" description="保存后先构建，构建成功才能给智能体用。失败时不影响正在用的版本。">
              <Form.Item label="Python 依赖包" field="pythonPackages" extra="每行一个，要写明版本" rules={[packageRule("==")]}>
                <Input.TextArea placeholder="pandas==2.2.3" autoSize={{ minRows: 3, maxRows: 8 }} />
              </Form.Item>
              <Form.Item label="Node.js 依赖包" field="nodePackages" extra="每行一个，要写明版本" rules={[packageRule("@")]}>
                <Input.TextArea placeholder="playwright@1.56.0" autoSize={{ minRows: 2, maxRows: 8 }} />
              </Form.Item>
              <Form.Item label="构建脚本" field="buildScript" extra="装完依赖后运行一次，结果会保存到版本里">
                <Input.TextArea placeholder="例如：mkdir -p /workspace/templates" autoSize={{ minRows: 3, maxRows: 10 }} />
              </Form.Item>
              <Form.Item
                label="构建时能访问哪里"
                field="buildDomains"
                extra="只在构建时生效，用来下载依赖包。输入域名后按回车"
                rules={[domainRule("域名格式不对")]}
              >
                <InputTag placeholder="例如：pypi.org" allowClear />
              </Form.Item>
            </FormSection>
            <FormSection title="运行">
              <Form.Item
                label="运行时能访问哪里"
                field="outbound"
                extra="不能超过“安全策略”允许的范围"
                rules={[{ required: true }]}
              >
                <Select
                  options={(Object.keys(OUTBOUND_LABEL) as OutboundMode[]).map((value) => ({ value, label: OUTBOUND_LABEL[value] }))}
                />
              </Form.Item>
              <Form.Item noStyle shouldUpdate={(previous, current) => previous.outbound !== current.outbound}>
                {(current) =>
                  current.outbound === "limited" ? (
                    <Form.Item
                      label="允许的域名"
                      field="outboundDomains"
                      extra="模型服务和已授权的连接器走平台通道，不用写在这里。留空表示只能走平台通道"
                      rules={[domainRule("域名格式不对")]}
                    >
                      <InputTag placeholder="例如：data.example.com" allowClear />
                    </Form.Item>
                  ) : null
                }
              </Form.Item>
              <Form.Item label="环境变量" extra="只放不敏感的配置。密钥请在智能体里选凭证，不要写在这里">
                <VariableList />
              </Form.Item>
              <Grid.Row gutter={16}>
                <Grid.Col span={12}>
                  <Form.Item label="空闲多久后回收" field="idleMinutes" rules={[{ required: true, message: "请输入时间" }]}>
                    <InputNumber min={5} max={1440} precision={0} suffix="分钟" />
                  </Form.Item>
                </Grid.Col>
                <Grid.Col span={12}>
                  <Form.Item label="最长运行" field="maxHours" rules={[{ required: true, message: "请输入时间" }]}>
                    <InputNumber min={1} max={72} precision={0} suffix="小时" />
                  </Form.Item>
                </Grid.Col>
              </Grid.Row>
            </FormSection>
          </>
        )}
      </Form>
    </FormPage>
  );
}
