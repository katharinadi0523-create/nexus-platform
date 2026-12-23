"use client";

import { Button, Form, Upload } from "@arco-design/web-react";
import { IconDownload, IconFile } from "@arco-design/web-react/icon";
import { FormDrawer } from "@/components/agentos/shared/form-drawer";
import { FORM_FIELD_EXTRA_CLASS } from "@/components/aiux/patterns/formPageLayout";
import { globalMessage } from "@/components/aiux/patterns/globalMessage";
import { addTermEntries, type TermBank, type TermEntry, type TermEntryKind } from "@/lib/mock/agentos/term-banks";
import { ENTRY_KIND_TEXT } from "./entry-kinds";
import { parseImportFile, type ImportPreview } from "./parse-import-file";

interface ImportValues {
  file?: ImportPreview;
}

function downloadTemplate(kind: TermEntryKind) {
  const text = ENTRY_KIND_TEXT[kind];
  const content = `${text.wordLabel},${text.contentLabel}\n${text.templateRow.join(",")}\n`;
  // 开头的 BOM 让 Excel 按 UTF-8 打开，中文不乱码。
  const url = URL.createObjectURL(new Blob(["\uFEFF", content], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = `${text.name}导入模板.csv`;
  link.click();
  URL.revokeObjectURL(url);
}

function FilePicker({
  kind,
  existing,
  value,
  onChange,
}: {
  kind: TermEntryKind;
  existing: TermEntry[];
  /** 由 Form.Item 传入 */
  value?: ImportPreview;
  onChange?: (value?: ImportPreview) => void;
}) {
  return (
    <div className="flex flex-col gap-3">
      <Upload
        drag
        accept=".csv,.xlsx"
        showUploadList={false}
        tip="支持 CSV、XLSX 格式，不超过 10 MB"
        beforeUpload={(file) => {
          void parseImportFile(file, kind, existing).then((preview) => onChange?.(preview));
          return false;
        }}
      />
      {value ? (
        <div className="flex min-w-0 items-center gap-2 rounded-[4px] border border-[color:var(--yb-border-2)] px-3 py-2 text-[14px] leading-[22px]">
          <IconFile className="shrink-0 text-[color:var(--color-text-3)]" />
          <span className="min-w-0 truncate text-[color:var(--color-text-1)]">{value.fileName}</span>
          {value.error ? null : (
            <span className="shrink-0 text-[color:var(--color-text-3)]">
              可导入 {value.entries.length} 条{value.skipped > 0 ? `，跳过 ${value.skipped} 条` : ""}
            </span>
          )}
          <Button type="text" size="mini" className="ml-auto shrink-0" onClick={() => onChange?.(undefined)}>
            移除
          </Button>
        </div>
      ) : null}
    </div>
  );
}

/** 从文件批量导入。选好文件就解析，确定前能看到会导入多少条。 */
export function ImportDrawer({
  bank,
  kind,
  visible,
  onClose,
}: {
  bank: TermBank;
  kind: TermEntryKind;
  visible: boolean;
  onClose: () => void;
}) {
  const [form] = Form.useForm<ImportValues>();
  const text = ENTRY_KIND_TEXT[kind];

  return (
    <FormDrawer<ImportValues>
      title={`导入${text.name}`}
      visible={visible}
      form={form}
      onSubmit={({ file }) => {
        if (!file) return;
        addTermEntries(bank.id, kind, file.entries);
        globalMessage.ok("导入");
      }}
      onClose={onClose}
    >
      <Form.Item label="模板">
        <Button type="secondary" icon={<IconDownload />} onClick={() => downloadTemplate(kind)}>
          下载模板
        </Button>
      </Form.Item>
      <Form.Item
        label="文件"
        field="file"
        extra={
          <span className={FORM_FIELD_EXTRA_CLASS}>
            第一列填{text.wordLabel}，第二列填{text.contentLabel}
            {kind === "synonym" ? "，多个同义词用顿号隔开" : ""}。已存在的词条会跳过。
          </span>
        }
        rules={[
          { required: true, message: "请选择文件" },
          { validator: (value, callback) => callback(value?.error) },
        ]}
      >
        <FilePicker kind={kind} existing={bank.entries[kind]} />
      </Form.Item>
    </FormDrawer>
  );
}
