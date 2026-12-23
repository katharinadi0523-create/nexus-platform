"use client";

import { Button, Form, Grid, Input, InputNumber, Select } from "@arco-design/web-react";
import { IconDelete, IconPlus } from "@arco-design/web-react/icon";
import { FormDrawer } from "@/components/agentos/shared/form-drawer";
import { FORM_DRAWER_WIDTH_MD } from "@/components/aiux/patterns/formPageLayout";
import { globalMessage } from "@/components/aiux/patterns/globalMessage";
import {
  addModelRoute,
  parseModelRef,
  ROUTE_CONDITION_LABEL,
  updateModelRoute,
  useModelRoutes,
  type ModelRoute,
  type ModelRouteInput,
  type RouteCondition,
} from "@/lib/mock/agentos/model-routes";
import { ModelRefSelect } from "./model-fields";

const EMPTY: Partial<ModelRouteInput> = { name: "", description: "", fallbacks: [""], rules: [], timeoutSec: 30, failTimes: 3, recoverMinutes: 10 };

const CONDITION_OPTIONS = (Object.keys(ROUTE_CONDITION_LABEL) as RouteCondition[]).map((value) => ({ value, label: ROUTE_CONDITION_LABEL[value] }));

export function ModelRouteDrawer({ visible, route, onClose }: { visible: boolean; route?: ModelRoute; onClose: () => void }) {
  const [form] = Form.useForm<ModelRouteInput>();
  const routes = useModelRoutes();
  const primary: string | undefined = Form.useWatch("primary", form);
  const fallbacks: string[] = Form.useWatch("fallbacks", form) ?? [];
  const rules: ModelRouteInput["rules"] = Form.useWatch("rules", form) ?? [];
  const chosen = fallbacks.filter(Boolean);
  const sameService = Boolean(primary && chosen.length && chosen.every((ref) => parseModelRef(ref).connectionId === parseModelRef(primary).connectionId));

  return (
    <FormDrawer<ModelRouteInput>
      title={route ? "编辑模型路由" : "创建模型路由"}
      visible={visible}
      form={form}
      width={FORM_DRAWER_WIDTH_MD}
      initialValues={route ?? EMPTY}
      onClose={onClose}
      onSubmit={(values) => {
        const input: ModelRouteInput = {
          name: values.name.trim(),
          description: values.description?.trim() ?? "",
          primary: values.primary,
          fallbacks: (values.fallbacks ?? []).filter(Boolean),
          rules: (values.rules ?? []).map((rule) => ({ condition: rule.condition, model: rule.model, tokens: rule.condition === "long" ? rule.tokens : undefined })),
          timeoutSec: values.timeoutSec,
          failTimes: values.failTimes,
          recoverMinutes: values.recoverMinutes,
        };
        if (route) updateModelRoute(route.id, input);
        else addModelRoute(input);
        globalMessage.ok(route ? "保存" : "创建");
      }}
    >
      <Form.Item
        label="名称"
        field="name"
        disabled={Boolean(route)}
        extra={route ? "智能体按名称选用，创建后不能改" : "智能体配置里按这个名称选用，创建后不能改"}
        rules={[
          { required: true, message: "请输入名称" },
          { validator: (value: string | undefined, callback) => callback(!route && routes.some((item) => item.name === value?.trim()) ? "已经有同名的路由" : undefined) },
        ]}
      >
        <Input placeholder="例如：通用对话" maxLength={20} showWordLimit />
      </Form.Item>
      <Form.Item label="描述" field="description">
        <Input placeholder="适合什么任务" maxLength={60} />
      </Form.Item>
      <Form.Item label="首选模型" field="primary" rules={[{ required: true, message: "请选择首选模型" }]}>
        <ModelRefSelect ariaLabel="首选模型" />
      </Form.Item>
      <Form.Item label="备选模型" extra={sameService ? <span className="text-[color:rgb(var(--warning-6))]">备选和首选都来自同一个服务，这个服务出问题时会一起用不了。</span> : "首选用不了时，从上往下依次尝试"}>
        <Form.List field="fallbacks">
          {(fields, { add, remove }) => (
            <div className="flex flex-col gap-2">
              {fields.map((item, index) => (
                <div key={item.key} className="flex items-start gap-2">
                  <span className="w-5 shrink-0 leading-8 text-[color:var(--color-text-3)] tabular-nums">{index + 1}</span>
                  <Form.Item
                    field={item.field}
                    className="mb-0 min-w-0 flex-1"
                    rules={[
                      { required: true, message: "请选择备选模型，不需要就删掉这一行" },
                      {
                        validator: (value: string | undefined, callback) => {
                          const values = (form.getFieldValue("fallbacks") ?? []) as string[];
                          if (value && value === form.getFieldValue("primary")) callback("和首选模型重复");
                          else if (value && values.indexOf(value) < index) callback("和上面的备选重复");
                          else callback();
                        },
                      },
                    ]}
                  >
                    <ModelRefSelect ariaLabel={`备选模型 ${index + 1}`} />
                  </Form.Item>
                  <Button type="text" icon={<IconDelete />} aria-label={`删除备选模型 ${index + 1}`} onClick={() => remove(index)} />
                </div>
              ))}
              {fields.length < 5 ? (
                <Button type="secondary" icon={<IconPlus />} onClick={() => add("")}>
                  添加备选
                </Button>
              ) : null}
            </div>
          )}
        </Form.List>
      </Form.Item>
      <Form.Item label="什么时候切到备选" extra="服务限流或明确报错时会直接切换。已经开始输出的回答不会中途换模型。">
        <Grid.Row gutter={16}>
          <Grid.Col span={8}>
            <Form.Item field="timeoutSec" className="mb-0" rules={[{ required: true, message: "请输入秒数" }]}>
              <InputNumber min={5} max={600} prefix="超过" suffix="秒没响应" aria-label="超时秒数" />
            </Form.Item>
          </Grid.Col>
          <Grid.Col span={8}>
            <Form.Item field="failTimes" className="mb-0" rules={[{ required: true, message: "请输入次数" }]}>
              <InputNumber min={1} max={10} prefix="连续" suffix="次后切换" aria-label="连续失败次数" />
            </Form.Item>
          </Grid.Col>
          <Grid.Col span={8}>
            <Form.Item field="recoverMinutes" className="mb-0" rules={[{ required: true, message: "请输入分钟数" }]}>
              <InputNumber min={1} max={120} prefix="每" suffix="分钟试切回" aria-label="试切回间隔" />
            </Form.Item>
          </Grid.Col>
        </Grid.Row>
      </Form.Item>
      <Form.Item label="按内容选模型" extra="符合条件的请求直接用指定的模型，都不符合时用首选模型">
        <Form.List field="rules">
          {(fields, { add, remove }) => (
            <div className="flex flex-col gap-2">
              {fields.map((item, index) => (
                <div key={item.key} className="flex items-start gap-2">
                  <Form.Item field={`${item.field}.condition`} className="mb-0 w-[136px] shrink-0">
                    <Select options={CONDITION_OPTIONS} aria-label="条件" onChange={() => form.setFieldValue(`${item.field}.model` as never, undefined as never)} />
                  </Form.Item>
                  {rules[index]?.condition === "long" ? (
                    <Form.Item field={`${item.field}.tokens`} className="mb-0 w-[168px] shrink-0" rules={[{ required: true, message: "请输入 Token 数" }]}>
                      <InputNumber min={1000} step={1000} prefix="超过" suffix="Token" aria-label="Token 数" />
                    </Form.Item>
                  ) : null}
                  <Form.Item field={`${item.field}.model`} className="mb-0 min-w-0 flex-1" rules={[{ required: true, message: "请选择模型" }]}>
                    <ModelRefSelect ariaLabel="指定模型" imageOnly={rules[index]?.condition === "image"} />
                  </Form.Item>
                  <Button type="text" icon={<IconDelete />} aria-label="删除条件" onClick={() => remove(index)} />
                </div>
              ))}
              <Button type="secondary" icon={<IconPlus />} onClick={() => add({ condition: "long", tokens: 60000 })}>
                添加条件
              </Button>
            </div>
          )}
        </Form.List>
      </Form.Item>
    </FormDrawer>
  );
}
