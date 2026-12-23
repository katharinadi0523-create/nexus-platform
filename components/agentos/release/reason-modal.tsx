"use client";

import { useEffect, type ReactNode } from "react";
import { Form, Input, Modal } from "@arco-design/web-react";

/** 需要留下原因的操作：原因会写进审计记录。 */
export function ReasonModal({
  title,
  description,
  label = "原因",
  placeholder,
  okText,
  danger,
  optional,
  visible,
  onSubmit,
  onClose,
  children,
}: {
  title: string;
  description?: ReactNode;
  label?: string;
  placeholder?: string;
  okText: string;
  danger?: boolean;
  optional?: boolean;
  visible: boolean;
  onSubmit: (reason: string) => void;
  onClose: () => void;
  children?: ReactNode;
}) {
  const [form] = Form.useForm<{ reason: string }>();

  useEffect(() => {
    if (visible) form.resetFields();
  }, [visible, form]);

  const submit = async () => {
    let reason = "";
    try {
      reason = ((await form.validate()).reason ?? "").trim();
    } catch {
      return;
    }
    onClose();
    onSubmit(reason);
  };

  return (
    <Modal
      title={title}
      visible={visible}
      okText={okText}
      cancelText="取消"
      okButtonProps={danger ? { status: "danger" } : undefined}
      onOk={() => void submit()}
      onCancel={onClose}
      unmountOnExit
      style={{ width: 480 }}
    >
      {description ? (
        <p className="mb-4 text-[14px] leading-[22px] text-[color:var(--color-text-2)]">{description}</p>
      ) : null}
      {children}
      <Form form={form} layout="vertical" requiredSymbol>
        <Form.Item
          label={label}
          field="reason"
          style={{ marginBottom: 0 }}
          rules={optional ? undefined : [{ required: true, match: /\S/, message: `请填写${label}` }]}
        >
          <Input.TextArea placeholder={placeholder} maxLength={200} showWordLimit autoSize={{ minRows: 3, maxRows: 6 }} />
        </Form.Item>
      </Form>
    </Modal>
  );
}
