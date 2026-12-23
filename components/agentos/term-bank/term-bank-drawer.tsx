"use client";

import { Form, Input } from "@arco-design/web-react";
import { FormDrawer } from "@/components/agentos/shared/form-drawer";
import { globalMessage } from "@/components/aiux/patterns/globalMessage";
import {
  addTermBank,
  updateTermBank,
  useTermBanks,
  type TermBank,
  type TermBankInput,
} from "@/lib/mock/agentos/term-banks";

/** 创建和编辑术语库；传 record 就是编辑。 */
export function TermBankDrawer({
  visible,
  record,
  onClose,
}: {
  visible: boolean;
  record?: TermBank | null;
  onClose: () => void;
}) {
  const [form] = Form.useForm<TermBankInput>();
  const banks = useTermBanks();

  const submit = (values: TermBankInput) => {
    const input = { name: values.name.trim(), description: (values.description ?? "").trim() };
    if (record) {
      updateTermBank(record.id, input);
      globalMessage.ok("保存");
    } else {
      addTermBank(input, "邸若楠");
      globalMessage.ok("创建");
    }
  };

  return (
    <FormDrawer<TermBankInput>
      title={record ? "编辑术语库" : "创建术语库"}
      visible={visible}
      form={form}
      initialValues={{ name: record?.name ?? "", description: record?.description ?? "" }}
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
              else if (banks.some((bank) => bank.id !== record?.id && bank.name === name)) callback("已有同名术语库");
              else callback();
            },
          },
        ]}
      >
        <Input placeholder="例如：医学检验术语" maxLength={50} showWordLimit />
      </Form.Item>
      <Form.Item label="描述" field="description">
        <Input.TextArea
          placeholder="说明收录哪些词、给哪些场景使用"
          maxLength={200}
          showWordLimit
          autoSize={{ minRows: 3, maxRows: 6 }}
        />
      </Form.Item>
    </FormDrawer>
  );
}
