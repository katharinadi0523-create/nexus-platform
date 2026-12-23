"use client";

import { Button, Form, Input } from "@arco-design/web-react";
import { FORM_FIELD_EXTRA_CLASS, FORM_PAGE_ARCO_CLASS } from "@/components/aiux/patterns/formPageLayout";
import { globalMessage } from "@/components/aiux/patterns/globalMessage";
import {
  applyMemoryChanges,
  memoryContentError,
  normalizeMemoryPath,
  updateMemory,
  type MemoryDraft,
  type MemoryItem,
  type MemoryStore,
} from "@/lib/mock/agentos/memory-stores";

/** 新增或编辑一条记忆。保存后回传最终路径。 */
export function MemoryEditor({
  store,
  memory,
  onDirty,
  onSaved,
  onCancel,
}: {
  store: MemoryStore;
  /** 不传是新增 */
  memory?: MemoryItem;
  onDirty: () => void;
  onSaved: (path: string) => void;
  onCancel: () => void;
}) {
  const [form] = Form.useForm<MemoryDraft>();

  const save = async () => {
    let values: MemoryDraft;
    try {
      values = await form.validate();
    } catch {
      return;
    }
    const draft = { path: normalizeMemoryPath(values.path).path, content: values.content };
    if (memory) updateMemory(store.id, memory.id, draft);
    else applyMemoryChanges(store.id, [draft]);
    globalMessage.ok(memory ? "保存" : "创建");
    onSaved(draft.path);
  };

  return (
    <div className="min-w-0 flex-1 overflow-y-auto p-6">
      <Form<MemoryDraft>
        form={form}
        layout="vertical"
        className={FORM_PAGE_ARCO_CLASS}
        requiredSymbol
        initialValues={{ path: memory?.path ?? "", content: memory?.content ?? "" }}
        onValuesChange={onDirty}
      >
        <Form.Item
          label="路径"
          field="path"
          extra={<span className={FORM_FIELD_EXTRA_CLASS}>用 / 分目录，例如 /处置步骤/网关超时.md</span>}
          rules={[
            { required: true, message: "请输入路径" },
            {
              validator: (value, callback) => {
                if (!value) return callback();
                const { path, error } = normalizeMemoryPath(value);
                if (error) return callback(error);
                const taken = store.memories.some((item) => item.id !== memory?.id && item.path === path);
                callback(taken ? "这个路径已有记忆" : undefined);
              },
            },
          ]}
        >
          <Input placeholder="/目录/名称.md" maxLength={200} />
        </Form.Item>
        <Form.Item
          label="内容"
          field="content"
          extra={<span className={FORM_FIELD_EXTRA_CLASS}>一条只写一个主题，单条不超过 100 KB</span>}
          rules={[
            { required: true, message: "请输入内容" },
            { validator: (value, callback) => callback(value ? memoryContentError(value) : undefined) },
          ]}
        >
          <Input.TextArea placeholder="支持 Markdown" autoSize={{ minRows: 12, maxRows: 24 }} />
        </Form.Item>
      </Form>
      <div className="flex items-center gap-3">
        <Button type="primary" onClick={() => void save()}>
          保存
        </Button>
        <Button type="secondary" onClick={onCancel}>
          取消
        </Button>
      </div>
    </div>
  );
}
