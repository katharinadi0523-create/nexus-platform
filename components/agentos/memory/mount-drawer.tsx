"use client";

import { Form, Input } from "@arco-design/web-react";
import { AgentSelect } from "@/components/agentos/shared/agent-fields";
import { FormDrawer } from "@/components/agentos/shared/form-drawer";
import { OptionCards } from "@/components/agentos/shared/option-cards";
import { FORM_FIELD_EXTRA_CLASS } from "@/components/aiux/patterns/formPageLayout";
import { globalMessage } from "@/components/aiux/patterns/globalMessage";
import { useAgents } from "@/lib/agentos/agent-store";
import {
  MEMORY_INSTRUCTIONS_MAX_LENGTH,
  MOUNTS_PER_AGENT,
  saveMemoryMount,
  useMemoryStores,
  type MemoryMount,
  type MemoryStore,
} from "@/lib/mock/agentos/memory-stores";

type MountFormValues = Omit<MemoryMount, "updatedAt">;

export const MEMORY_ACCESS_OPTIONS = [
  { value: "read_only", title: "只读", description: "只能查，不能改。会处理网页、来信等外部内容的智能体选这个" },
  { value: "read_write", title: "可读写", description: "可以写入和修改，其他挂载方会读到它写的内容" },
];

/** 把记忆库挂载给智能体；传 record 是修改已有挂载。 */
export function MountDrawer({
  store,
  visible,
  record,
  onClose,
}: {
  store: MemoryStore;
  visible: boolean;
  record?: MemoryMount;
  onClose: () => void;
}) {
  const [form] = Form.useForm<MountFormValues>();
  const stores = useMemoryStores();
  const agents = useAgents();
  const candidates = record
    ? agents.filter((agent) => agent.id === record.agentId)
    : agents.filter((agent) => !store.mounts.some((mount) => mount.agentId === agent.id));

  const mountCount = (agentId: string) =>
    stores.filter((item) => !item.archivedAt && item.mounts.some((mount) => mount.agentId === agentId)).length;

  return (
    <FormDrawer<MountFormValues>
      title={record ? "编辑挂载" : "挂载给智能体"}
      visible={visible}
      form={form}
      initialValues={{
        agentId: record?.agentId,
        access: record?.access ?? "read_only",
        instructions: record?.instructions ?? "",
      }}
      onSubmit={(values) => {
        saveMemoryMount(store.id, {
          agentId: record?.agentId ?? values.agentId,
          access: values.access,
          instructions: values.instructions?.trim() ?? "",
        });
        globalMessage.ok(record ? "保存" : "挂载");
      }}
      onClose={onClose}
    >
      <Form.Item
        label="智能体"
        field="agentId"
        disabled={Boolean(record)}
        rules={[
          { required: true, message: "请选择智能体" },
          {
            validator: (value, callback) =>
              callback(
                !record && value && mountCount(value) >= MOUNTS_PER_AGENT
                  ? `这个智能体已挂载 ${MOUNTS_PER_AGENT} 个记忆库，请先移除一个`
                  : undefined
              ),
          },
        ]}
      >
        <AgentSelect agents={candidates} placeholder="请选择智能体" />
      </Form.Item>
      <Form.Item label="权限" field="access">
        <OptionCards options={MEMORY_ACCESS_OPTIONS} columns={2} ariaLabel="权限" />
      </Form.Item>
      <Form.Item
        label="使用说明"
        field="instructions"
        extra={<span className={FORM_FIELD_EXTRA_CLASS}>告诉智能体什么时候查、什么内容可以写。新会话开始生效</span>}
      >
        <Input.TextArea
          placeholder="例如：处理告警前先按系统名查处置步骤"
          maxLength={MEMORY_INSTRUCTIONS_MAX_LENGTH}
          showWordLimit
          autoSize={{ minRows: 4, maxRows: 10 }}
        />
      </Form.Item>
    </FormDrawer>
  );
}
