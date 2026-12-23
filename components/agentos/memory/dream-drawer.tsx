"use client";

import { Checkbox, Form, Input, Select } from "@arco-design/web-react";
import { FormDrawer } from "@/components/agentos/shared/form-drawer";
import { OptionCards } from "@/components/agentos/shared/option-cards";
import { FORM_FIELD_EXTRA_CLASS } from "@/components/aiux/patterns/formPageLayout";
import { globalMessage } from "@/components/aiux/patterns/globalMessage";
import { addDreamJob, DREAM_SESSIONS, type DreamInput, type DreamJob } from "@/lib/mock/agentos/memory-dreams";
import { useMemoryStores } from "@/lib/mock/agentos/memory-stores";

const MODELS = [
  { value: "standard", title: "标准", description: "更快更省，适合日常整理" },
  { value: "advanced", title: "增强", description: "内容多、冲突多时使用" },
];

/** 发起一次记忆沉淀。结果先待审核，不直接改记忆库。 */
export function DreamDrawer({
  visible,
  storeId,
  onClose,
  onCreated,
}: {
  visible: boolean;
  storeId?: string;
  onClose: () => void;
  onCreated: (job: DreamJob) => void;
}) {
  const [form] = Form.useForm<DreamInput>();
  const stores = useMemoryStores().filter((store) => !store.archivedAt);

  return (
    <FormDrawer<DreamInput>
      title="发起记忆沉淀"
      visible={visible}
      form={form}
      initialValues={{
        storeId: stores.some((store) => store.id === storeId) ? storeId : undefined,
        useStoreContent: true,
        sessionIds: [],
        instructions: "",
        model: "standard",
      }}
      onSubmit={(values) => {
        const target = stores.find((store) => store.id === values.storeId);
        if (!target) return;
        const job = addDreamJob(target, { ...values, instructions: values.instructions?.trim() ?? "" });
        globalMessage.ok("创建");
        onCreated(job);
      }}
      onClose={onClose}
    >
      <Form.Item
        label="目标记忆库"
        field="storeId"
        extra={<span className={FORM_FIELD_EXTRA_CLASS}>整理结果先待审核，发布后才写入</span>}
        rules={[{ required: true, message: "请选择记忆库" }]}
      >
        <Select
          placeholder="请选择记忆库"
          options={stores.map((store) => ({ value: store.id, label: store.name }))}
        />
      </Form.Item>
      <Form.Item label="库里现有记忆" field="useStoreContent" triggerPropName="checked">
        <Checkbox>一起整理，合并重复内容并更新索引</Checkbox>
      </Form.Item>
      <Form.Item
        label="过往会话"
        field="sessionIds"
        dependencies={["useStoreContent"]}
        rules={[
          {
            validator: (value: string[] | undefined, callback) =>
              callback(
                value?.length || form.getFieldValue("useStoreContent") ? undefined : "请选择会话，或勾选库里现有记忆"
              ),
          },
        ]}
      >
        <Select mode="multiple" allowClear placeholder="选择要提炼经验的会话">
          {DREAM_SESSIONS.map((session) => (
            <Select.Option key={session.id} value={session.id}>
              {session.title}
              <span className="ml-2 text-[12px] text-[color:var(--color-text-3)]">{session.agentName}</span>
            </Select.Option>
          ))}
        </Select>
      </Form.Item>
      <Form.Item label="整理要求" field="instructions">
        <Input.TextArea
          placeholder="例如：合并重复的客户要求，检查承诺时间是否冲突"
          maxLength={4096}
          autoSize={{ minRows: 3, maxRows: 8 }}
        />
      </Form.Item>
      <Form.Item label="模型档位" field="model">
        <OptionCards options={MODELS} columns={2} ariaLabel="模型档位" />
      </Form.Item>
    </FormDrawer>
  );
}
