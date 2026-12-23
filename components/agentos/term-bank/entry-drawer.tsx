"use client";

import { Form, Input, InputTag } from "@arco-design/web-react";
import { FormDrawer } from "@/components/agentos/shared/form-drawer";
import { FORM_FIELD_EXTRA_CLASS } from "@/components/aiux/patterns/formPageLayout";
import { globalMessage } from "@/components/aiux/patterns/globalMessage";
import {
  addTermEntries,
  updateTermEntry,
  type TermBank,
  type TermEntry,
  type TermEntryInput,
  type TermEntryKind,
} from "@/lib/mock/agentos/term-banks";
import { ENTRY_KIND_TEXT, WORD_MAX_LENGTH } from "./entry-kinds";

/** 创建和编辑一条同义词或专有名词；传 record 就是编辑。 */
export function EntryDrawer({
  bank,
  kind,
  visible,
  record,
  onClose,
}: {
  bank: TermBank;
  kind: TermEntryKind;
  visible: boolean;
  record?: TermEntry | null;
  onClose: () => void;
}) {
  const [form] = Form.useForm<TermEntryInput>();
  const text = ENTRY_KIND_TEXT[kind];

  const submit = (values: TermEntryInput) => {
    const word = values.word.trim();
    const synonyms = (values.synonyms ?? []).map((item) => item.trim());
    const input: TermEntryInput = {
      word,
      synonyms: [...new Set(synonyms)].filter((item) => item && item !== word),
      definition: (values.definition ?? "").trim(),
    };
    if (record) {
      updateTermEntry(bank.id, kind, record.id, input);
      globalMessage.ok("保存");
    } else {
      addTermEntries(bank.id, kind, [input]);
      globalMessage.ok("创建");
    }
  };

  return (
    <FormDrawer<TermEntryInput>
      title={`${record ? "编辑" : "创建"}${text.name}`}
      visible={visible}
      form={form}
      initialValues={{
        word: record?.word ?? "",
        synonyms: record?.synonyms ?? [],
        definition: record?.definition ?? "",
      }}
      onSubmit={submit}
      onClose={onClose}
    >
      <Form.Item
        label={text.wordLabel}
        field="word"
        rules={[
          { required: true, message: `请输入${text.wordLabel}` },
          {
            validator: (value, callback) => {
              const word = value?.trim();
              if (value && !word) callback(`请输入${text.wordLabel}`);
              else if (bank.entries[kind].some((entry) => entry.id !== record?.id && entry.word === word)) {
                callback(`已有相同的${text.wordLabel}`);
              } else callback();
            },
          },
        ]}
      >
        <Input placeholder={`例如：${text.templateRow[0]}`} maxLength={WORD_MAX_LENGTH} showWordLimit />
      </Form.Item>
      {kind === "synonym" ? (
        <Form.Item
          label={text.contentLabel}
          field="synonyms"
          extra={<span className={FORM_FIELD_EXTRA_CLASS}>输入后按回车添加，可以添加多个</span>}
        >
          <InputTag placeholder="例如：糖耐量" allowClear saveOnBlur />
        </Form.Item>
      ) : (
        <Form.Item label={text.contentLabel} field="definition">
          <Input.TextArea placeholder="说明这个名词的含义" autoSize={{ minRows: 4, maxRows: 8 }} />
        </Form.Item>
      )}
    </FormDrawer>
  );
}
