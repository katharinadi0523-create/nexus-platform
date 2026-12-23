"use client";

import { Link as ArcoLink, Modal } from "@arco-design/web-react";
import { DataTable } from "@/components/agentos/shared/data-table";
import { TableEllipsisCell } from "@/components/aiux/components/TableEllipsisCell";
import { globalMessage } from "@/components/aiux/patterns/globalMessage";
import {
  isVersionInUse,
  removeVersion,
  setVersionDisabled,
  splitLines,
  useEnvironmentState,
  type EnvironmentRecord,
  type EnvironmentVersion,
} from "@/lib/mock/agentos/environments";
import { VersionStatusDot } from "./environment-fields";

function buildLog(item: EnvironmentVersion) {
  return [
    "拉取镜像",
    ...splitLines(item.config.pythonPackages).map((name) => `安装 ${name}`),
    ...splitLines(item.config.nodePackages).map((name) => `安装 ${name}`),
    ...(item.config.buildScript ? ["运行构建脚本"] : []),
    item.status === "building" ? "正在构建" : item.status === "failed" ? `构建失败：${item.failReason}` : "构建完成",
  ].join("\n");
}

export function EnvironmentVersions({ env }: { env: EnvironmentRecord }) {
  const { bindings } = useEnvironmentState();
  const editable = env.source === "custom";
  const usedCount = (item: EnvironmentVersion) =>
    bindings.filter((binding) => isVersionInUse(env, item.version, [binding])).length;

  const showLog = (item: EnvironmentVersion) => {
    Modal.info({
      title: `v${item.version} 构建记录`,
      content: <pre className="font-mono text-[13px] leading-[20px] whitespace-pre-wrap">{buildLog(item)}</pre>,
    });
  };

  const toggle = (item: EnvironmentVersion) => {
    if (item.status === "disabled") {
      setVersionDisabled(env.id, item.version, false);
      globalMessage.ok("启用");
      return;
    }
    Modal.confirm({
      title: `确定要停用 v${item.version} 吗？`,
      content: "停用后不能再选用这个版本。固定使用它的智能体不受影响，跟随最新的会改用上一个可用版本。",
      okText: "确定",
      cancelText: "取消",
      onOk: () => {
        setVersionDisabled(env.id, item.version, true);
        globalMessage.ok("停用");
      },
    });
  };

  const confirmDelete = (item: EnvironmentVersion) => {
    Modal.confirm({
      title: `确定要删除 v${item.version} 吗？`,
      content: "删除后不可恢复。",
      okText: "确定",
      cancelText: "取消",
      onOk: () => {
        removeVersion(env.id, item.version);
        globalMessage.ok("删除");
      },
    });
  };

  return (
    <DataTable
      rows={env.versions}
      rowKey={(item) => String(item.version)}
      scrollX={1060}
      columns={[
        { title: "版本", width: 80, render: (_, item) => `v${item.version}` },
        { title: "状态", width: 110, render: (_, item) => <VersionStatusDot status={item.status} /> },
        {
          title: "改动",
          width: 220,
          render: (_, item) => <TableEllipsisCell tooltip={item.note}>{item.note}</TableEllipsisCell>,
        },
        { title: "使用的智能体", width: 110, render: (_, item) => usedCount(item) },
        { title: "构建用时", width: 100, render: (_, item) => (item.buildSeconds ? `${item.buildSeconds} 秒` : "—") },
        { title: "创建人", width: 90, dataIndex: "createdBy" },
        { title: "创建时间", width: 160, dataIndex: "createdAt" },
        {
          title: "操作",
          width: 180,
          fixed: "right",
          render: (_, item) => (
            <span className="service-manage-actions inline-flex items-center gap-3">
              <ArcoLink onClick={() => showLog(item)}>构建记录</ArcoLink>
              {editable && (item.status === "ready" || item.status === "disabled") ? (
                <ArcoLink onClick={() => toggle(item)}>{item.status === "disabled" ? "启用" : "停用"}</ArcoLink>
              ) : null}
              {editable && item.status !== "building" && usedCount(item) === 0 && env.versions.length > 1 ? (
                <ArcoLink status="error" onClick={() => confirmDelete(item)}>
                  删除
                </ArcoLink>
              ) : null}
            </span>
          ),
        },
      ]}
    />
  );
}
