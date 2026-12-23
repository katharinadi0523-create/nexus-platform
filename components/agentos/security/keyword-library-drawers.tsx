"use client";

import {
  Button as ArcoButton,
  Drawer,
  Form,
  Input as ArcoInput,
  Select as ArcoSelect,
  type FormInstance,
} from "@arco-design/web-react";
import { FieldList } from "@/components/agentos/shared/field-list";
import { FormDrawer } from "@/components/agentos/shared/form-drawer";
import {
  FORM_DRAWER_ARCO_CLASS,
  FORM_DRAWER_WIDTH,
} from "@/components/aiux/patterns/formPageLayout";
import type { KeywordLibrary } from "./legacy-data";

export interface LibraryFormValues {
  name: string;
  type: "whitelist" | "blacklist";
  keywords: string;
}

export function KeywordLibraryDrawers({
  createOpen,
  form,
  onSubmitCreate,
  onCloseCreate,
  viewingLib,
  onCloseDetail,
}: {
  createOpen: boolean;
  form: FormInstance<LibraryFormValues>;
  onSubmitCreate: (values: LibraryFormValues) => void;
  onCloseCreate: () => void;
  viewingLib: KeywordLibrary | null;
  onCloseDetail: () => void;
}) {
  return (
    <>
      <FormDrawer<LibraryFormValues>
        title="创建关键词库"
        visible={createOpen}
        form={form}
        initialValues={{ name: "", type: "blacklist", keywords: "" }}
        onSubmit={onSubmitCreate}
        onClose={onCloseCreate}
      >
        <Form.Item
          label="词库名称"
          field="name"
          rules={[{ required: true, message: "请输入词库名称" }]}
        >
          <ArcoInput placeholder="请输入词库名称" allowClear />
        </Form.Item>
        <Form.Item
          label="词库类型"
          field="type"
          rules={[{ required: true, message: "请选择词库类型" }]}
        >
          <ArcoSelect>
            <ArcoSelect.Option value="blacklist">黑名单词库</ArcoSelect.Option>
            <ArcoSelect.Option value="whitelist">白名单词库</ArcoSelect.Option>
          </ArcoSelect>
        </Form.Item>
        <Form.Item
          label="关键词（每行一个）"
          field="keywords"
          rules={[{ required: true, message: "请至少输入一个关键词" }]}
        >
          <ArcoInput.TextArea
            placeholder="每行输入一个关键词"
            autoSize={{ minRows: 4, maxRows: 8 }}
          />
        </Form.Item>
      </FormDrawer>

      <Drawer
        className={FORM_DRAWER_ARCO_CLASS}
        width={FORM_DRAWER_WIDTH}
        title={viewingLib ? `${viewingLib.name} · 词库详情` : "词库详情"}
        visible={Boolean(viewingLib)}
        onCancel={onCloseDetail}
        unmountOnExit
        footer={
          <div className="flex items-center gap-3">
            <ArcoButton type="secondary" onClick={onCloseDetail}>
              关闭
            </ArcoButton>
          </div>
        }
      >
        {viewingLib ? (
          <FieldList
            columns={1}
            labelWidth={96}
            fields={[
              { label: "词库名称", value: viewingLib.name },
              { label: "词库ID", value: viewingLib.libraryId },
              {
                label: "词库类型",
                value: viewingLib.type === "whitelist" ? "白名单词库" : "黑名单词库",
              },
              {
                label: "应用状态",
                value: viewingLib.applicationStatus === "applied" ? "已应用" : "未应用",
              },
              { label: "关键词数量", value: `${viewingLib.keywordCount} 条` },
              { label: "创建人", value: viewingLib.creator },
              { label: "更新时间", value: viewingLib.updateTime },
            ]}
          />
        ) : null}
      </Drawer>
    </>
  );
}
