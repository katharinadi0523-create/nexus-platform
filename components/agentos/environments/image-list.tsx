"use client";

import { useMemo, useState } from "react";
import { Button, Form, Input, Link as ArcoLink, Modal } from "@arco-design/web-react";
import { IconPlus } from "@arco-design/web-react/icon";
import { useRouter } from "next/navigation";
import { CredentialSelect } from "@/components/agentos/shared/credential-select";
import { DataTable } from "@/components/agentos/shared/data-table";
import { FormDrawer } from "@/components/agentos/shared/form-drawer";
import { TableColumnFilterTitle } from "@/components/aiux/components/TableColumnFilterTitle";
import { TableEllipsisCell } from "@/components/aiux/components/TableEllipsisCell";
import { globalMessage } from "@/components/aiux/patterns/globalMessage";
import {
  addImage,
  IMAGE_STATUS_LABEL,
  removeImage,
  useEnvironmentState,
  type EnvironmentImage,
} from "@/lib/mock/agentos/environments";
import { ImageStatusDot } from "./environment-fields";

interface ImageValues {
  name: string;
  address: string;
  software: string;
  credentialId?: string;
}

const KIND_LABEL: Record<EnvironmentImage["kind"], string> = { platform: "平台镜像", custom: "自定义镜像" };

export function ImageList() {
  const router = useRouter();
  const { images, environments } = useEnvironmentState();
  const [kind, setKind] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [form] = Form.useForm<ImageValues>();

  const rows = useMemo(
    () => images.filter((image) => (!kind || image.kind === kind) && (!status || image.status === status)),
    [images, kind, status]
  );
  const usedBy = (image: EnvironmentImage) =>
    environments.filter((env) => env.versions.some((item) => item.config.imageId === image.id));

  const confirmRemove = (image: EnvironmentImage) => {
    const names = usedBy(image).map((env) => env.name);
    if (names.length > 0) {
      Modal.info({ title: `「${image.name}」还不能删除`, content: `${names.join("、")}的版本里用到了它。` });
      return;
    }
    Modal.confirm({
      title: `确定要删除「${image.name}」吗？`,
      content: "只删除平台里的登记，不会动镜像仓库里的文件。",
      okText: "确定",
      cancelText: "取消",
      onOk: () => {
        removeImage(image.id);
        globalMessage.ok("删除");
      },
    });
  };

  return (
    <>
      <DataTable
        rows={rows}
        rowKey={(image) => image.id}
        searchPlaceholder="搜索镜像名称或预装软件"
        searchText={(image) => `${image.name} ${image.address} ${image.software}`}
        scrollX={1180}
        actions={
          <Button type="primary" icon={<IconPlus />} onClick={() => setAdding(true)}>
            添加镜像
          </Button>
        }
        columns={[
          { title: "名称", width: 140, dataIndex: "name" },
          {
            title: (
              <TableColumnFilterTitle
                title="类型"
                options={Object.entries(KIND_LABEL).map(([value, label]) => ({ value, label }))}
                value={kind}
                onChange={setKind}
              />
            ),
            width: 110,
            render: (_, image) => KIND_LABEL[image.kind],
          },
          {
            title: (
              <TableColumnFilterTitle
                title="状态"
                options={Object.entries(IMAGE_STATUS_LABEL).map(([value, label]) => ({ value, label }))}
                value={status}
                onChange={setStatus}
              />
            ),
            width: 120,
            render: (_, image) => <ImageStatusDot status={image.status} />,
          },
          { title: "版本", width: 90, dataIndex: "version" },
          {
            title: "预装软件",
            width: 230,
            render: (_, image) => <TableEllipsisCell tooltip={image.software}>{image.software}</TableEllipsisCell>,
          },
          {
            title: "镜像地址",
            width: 210,
            render: (_, image) => <TableEllipsisCell tooltip={image.address}>{image.address}</TableEllipsisCell>,
          },
          { title: "使用环境", width: 90, render: (_, image) => usedBy(image).length },
          { title: "更新时间", width: 160, dataIndex: "updatedAt" },
          {
            title: "操作",
            width: 140,
            fixed: "right",
            render: (_, image) =>
              image.kind === "platform" ? (
                "—"
              ) : (
                <span className="service-manage-actions inline-flex items-center gap-3">
                  {image.status === "failed" ? (
                    <ArcoLink onClick={() => Modal.info({ title: "检查未通过的原因", content: image.failReason })}>查看原因</ArcoLink>
                  ) : null}
                  {image.status === "pending" ? <ArcoLink onClick={() => router.push("/approvals")}>查看审批</ArcoLink> : null}
                  <ArcoLink status="error" onClick={() => confirmRemove(image)}>
                    删除
                  </ArcoLink>
                </span>
              ),
          },
        ]}
      />
      <FormDrawer<ImageValues>
        title="添加镜像"
        visible={adding}
        form={form}
        onClose={() => setAdding(false)}
        onSubmit={(values) => {
          addImage({ ...values, software: values.software || "—" });
          globalMessage.ok("添加");
        }}
      >
        <p className="mb-4 text-[14px] leading-[22px] text-[color:var(--color-text-3)]">
          添加后先做安全检查，再由管理员审批，通过后才能在环境里选用。
        </p>
        <Form.Item label="名称" field="name" rules={[{ required: true, message: "请输入名称" }]}>
          <Input placeholder="例如：风控模型镜像" maxLength={30} showWordLimit />
        </Form.Item>
        <Form.Item
          label="镜像地址"
          field="address"
          extra="要写明版本，不能用 latest"
          rules={[
            { required: true, message: "请输入镜像地址" },
            {
              validator: (value, callback) => {
                const tag = value?.split("/").pop()?.split(":")[1];
                callback(value && (!tag || tag === "latest") ? "请写明镜像版本" : undefined);
              },
            },
          ]}
        >
          <Input placeholder="例如：registry.example.com/risk/runtime:1.8" />
        </Form.Item>
        <Form.Item label="仓库凭证" field="credentialId" extra="公开镜像不用填">
          <CredentialSelect usedFor="镜像仓库" defaults={{ name: "镜像仓库凭证", envKey: "REGISTRY_TOKEN" }} />
        </Form.Item>
        <Form.Item label="预装软件" field="software">
          <Input placeholder="例如：Python 3.11、风控评分库" />
        </Form.Item>
      </FormDrawer>
    </>
  );
}
