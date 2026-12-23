"use client";

import { useEffect, type ReactNode } from "react";
import { Button, Drawer, Form, type FormInstance } from "@arco-design/web-react";
import {
  FORM_DRAWER_ARCO_CLASS,
  FORM_DRAWER_WIDTH,
  FORM_PAGE_ARCO_CLASS,
  FORM_PAGE_FORM_STYLE,
} from "@/components/aiux/patterns/formPageLayout";

/** 新增和编辑用的抽屉表单。校验不通过只标红，通过后把值交给 onSubmit 并关闭。 */
export function FormDrawer<Values extends object>({
  title,
  visible,
  form,
  initialValues,
  okText = "确定",
  extraActions,
  width = FORM_DRAWER_WIDTH,
  onSubmit,
  onClose,
  children,
}: {
  title: string;
  visible: boolean;
  form: FormInstance<Values>;
  initialValues?: Partial<Values>;
  okText?: string;
  /** 底部额外按钮，如“测试连接” */
  extraActions?: ReactNode;
  width?: number;
  onSubmit: (values: Values) => void;
  onClose: () => void;
  children: ReactNode;
}) {
  useEffect(() => {
    if (visible) form.resetFields();
  }, [visible, form]);

  const submit = async () => {
    try {
      onSubmit((await form.validate()) as Values);
    } catch {
      return;
    }
    onClose();
  };

  return (
    <Drawer
      className={FORM_DRAWER_ARCO_CLASS}
      width={width}
      title={title}
      visible={visible}
      onCancel={onClose}
      unmountOnExit
      footer={
        <div className="flex items-center gap-3">
          <Button type="primary" onClick={() => void submit()}>
            {okText}
          </Button>
          {extraActions}
          <Button type="secondary" onClick={onClose}>
            取消
          </Button>
        </div>
      }
    >
      <Form<Values>
        form={form}
        layout="vertical"
        className={FORM_PAGE_ARCO_CLASS}
        style={FORM_PAGE_FORM_STYLE}
        requiredSymbol
        initialValues={initialValues}
      >
        {children}
      </Form>
    </Drawer>
  );
}
