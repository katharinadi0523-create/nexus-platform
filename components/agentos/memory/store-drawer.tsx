"use client";

import { Button, Form, Input, Select, Upload } from "@arco-design/web-react";
import { FormDrawer } from "@/components/agentos/shared/form-drawer";
import { OptionCards, type OptionCard } from "@/components/agentos/shared/option-cards";
import { FORM_FIELD_EXTRA_CLASS } from "@/components/aiux/patterns/formPageLayout";
import { globalMessage } from "@/components/aiux/patterns/globalMessage";
import {
  addMemoryStore,
  memoryContentError,
  normalizeMemoryPath,
  updateMemoryStore,
  useMemoryStores,
  type MemoryDraft,
  type MemoryStore,
  type MemoryStoreInput,
} from "@/lib/mock/agentos/memory-stores";

type StoreOrigin = "blank" | "template" | "copy" | "import";

interface StoreFormValues extends MemoryStoreInput {
  origin: StoreOrigin;
  sourceId?: string;
  files?: MemoryDraft[];
}

const ORIGINS: (OptionCard & { value: StoreOrigin })[] = [
  { value: "blank", title: "空白", description: "先建库，之后再写" },
  { value: "template", title: "项目模板", description: "带角色、决定、经验三个文件" },
  { value: "copy", title: "复制已有库", description: "复制当前记忆，不带历史和挂载" },
  { value: "import", title: "导入 Markdown", description: "一个文件存成一条记忆" },
];

const TEMPLATE: MemoryDraft[] = [
  { path: "/关键角色.md", content: "# 关键角色\n\n- 谁做决定：\n- 谁负责执行：" },
  { path: "/关键决定.md", content: "# 关键决定\n\n- 决定、原因和决定人：" },
  { path: "/经验教训.md", content: "# 经验教训\n\n- 下次可以直接用的做法：" },
];

function FileImport({ value = [], onChange }: { value?: MemoryDraft[]; onChange?: (files: MemoryDraft[]) => void }) {
  return (
    <div className="flex flex-col gap-2">
      <Upload
        drag
        multiple
        accept=".md"
        showUploadList={false}
        tip="支持多个 .md 文件，单个不超过 100 KB"
        beforeUpload={(_, files) => {
          void Promise.all(
            files.map(async (file) => ({ path: normalizeMemoryPath(file.name).path, content: await file.text() }))
          ).then((drafts) => {
            const paths = new Set(drafts.map((draft) => draft.path));
            onChange?.([...value.filter((item) => !paths.has(item.path)), ...drafts]);
          });
          return false;
        }}
      />
      {value.map((file) => (
        <div
          key={file.path}
          className="flex min-w-0 items-center justify-between gap-2 rounded-[4px] border border-[color:var(--yb-border-2)] py-1 pr-1 pl-3 text-[14px] leading-[22px]"
        >
          <span className="min-w-0 truncate">{file.path}</span>
          <Button
            type="text"
            size="mini"
            aria-label={`移除 ${file.path}`}
            onClick={() => onChange?.(value.filter((item) => item.path !== file.path))}
          >
            移除
          </Button>
        </div>
      ))}
    </div>
  );
}

/** 创建和编辑记忆库。传 record 是编辑；传 copyFrom 是从它复制一个新库。 */
export function StoreDrawer({
  visible,
  record,
  copyFrom,
  onClose,
  onCreated,
}: {
  visible: boolean;
  record?: MemoryStore | null;
  copyFrom?: MemoryStore | null;
  onClose: () => void;
  onCreated?: (store: MemoryStore) => void;
}) {
  const [form] = Form.useForm<StoreFormValues>();
  const origin = Form.useWatch("origin", form) as StoreOrigin | undefined;
  const stores = useMemoryStores();

  const draftsOf = (values: StoreFormValues): MemoryDraft[] => {
    if (values.origin === "template") return TEMPLATE;
    if (values.origin === "import") return values.files ?? [];
    if (values.origin === "copy") {
      const source = stores.find((store) => store.id === values.sourceId);
      return (source?.memories ?? []).map(({ path, content }) => ({ path, content }));
    }
    return [];
  };

  const submit = (values: StoreFormValues) => {
    const input = { name: values.name.trim(), description: values.description.trim() };
    if (record) {
      updateMemoryStore(record.id, input);
      globalMessage.ok("保存");
      return;
    }
    const created = addMemoryStore(input, draftsOf(values));
    globalMessage.ok("创建");
    onCreated?.(created);
  };

  return (
    <FormDrawer<StoreFormValues>
      title={record ? "编辑记忆库" : "创建记忆库"}
      visible={visible}
      form={form}
      initialValues={{
        name: record?.name ?? (copyFrom ? `${copyFrom.name} 副本` : ""),
        description: record?.description ?? copyFrom?.description ?? "",
        origin: copyFrom ? "copy" : "blank",
        sourceId: copyFrom?.id,
        files: [],
      }}
      onSubmit={submit}
      onClose={onClose}
    >
      <Form.Item
        label="名称"
        field="name"
        rules={[
          { required: true, message: "请输入名称" },
          {
            validator: (value, callback) => {
              const name = value?.trim();
              if (value && !name) callback("请输入名称");
              else if (stores.some((store) => store.id !== record?.id && store.name === name)) callback("已有同名记忆库");
              else callback();
            },
          },
        ]}
      >
        <Input placeholder="例如：运维处置经验" maxLength={50} showWordLimit />
      </Form.Item>
      <Form.Item
        label="描述"
        field="description"
        extra={<span className={FORM_FIELD_EXTRA_CLASS}>智能体会读到这段描述，据此判断什么时候查这个库</span>}
        rules={[
          { required: true, message: "请输入描述" },
          { validator: (value, callback) => callback(value && !value.trim() ? "请输入描述" : undefined) },
        ]}
      >
        <Input.TextArea
          placeholder="说明里面记了什么、什么任务要先查它"
          maxLength={300}
          showWordLimit
          autoSize={{ minRows: 3, maxRows: 6 }}
        />
      </Form.Item>
      {record ? null : (
        <>
          <Form.Item label="初始内容" field="origin">
            <OptionCards options={ORIGINS} columns={2} ariaLabel="初始内容" />
          </Form.Item>
          {origin === "copy" ? (
            <Form.Item label="来源记忆库" field="sourceId" rules={[{ required: true, message: "请选择来源记忆库" }]}>
              <Select
                placeholder="请选择记忆库"
                options={stores.map((store) => ({ value: store.id, label: `${store.name}（${store.memories.length} 条）` }))}
              />
            </Form.Item>
          ) : null}
          {origin === "import" ? (
            <Form.Item
              label="文件"
              field="files"
              rules={[
                {
                  validator: (value: MemoryDraft[] | undefined, callback) => {
                    if (!value?.length) return callback("请选择文件");
                    const invalid = value.find((file) => memoryContentError(file.content));
                    callback(invalid ? `${invalid.path} 是空文件或超过 100 KB` : undefined);
                  },
                },
              ]}
            >
              <FileImport />
            </Form.Item>
          ) : null}
        </>
      )}
    </FormDrawer>
  );
}
