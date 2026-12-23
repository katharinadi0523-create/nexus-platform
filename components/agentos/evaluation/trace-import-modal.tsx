"use client";

import { useState } from "react";
import { Button, Modal, Table, type TableColumnProps } from "@arco-design/web-react";
import { ListTableStatusDot, STATUS_DOT_COLOR } from "@/components/aiux/components/ListTableStatusDot";
import { TableEllipsisCell } from "@/components/aiux/components/TableEllipsisCell";
import { globalMessage } from "@/components/aiux/patterns/globalMessage";
import { LIST_TABLE_NO_DATA_ELEMENT } from "@/components/aiux/patterns/listTableNoDataElement";
import { findAgent } from "@/lib/mock/agentos/agents";
import {
  TRACE_SESSION_CANDIDATES,
  type TraceSessionCandidate,
} from "@/lib/mock/agentos/evaluation";
import { evaluationActions } from "./store";

export function TraceImportModal({
  datasetId,
  datasetName,
  visible,
  onClose,
}: {
  datasetId: string | null;
  datasetName?: string;
  visible: boolean;
  onClose: () => void;
}) {
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const handleClose = () => {
    setSelectedIds([]);
    onClose();
  };

  const handleConfirm = () => {
    if (!datasetId || selectedIds.length === 0) return;
    const picked = TRACE_SESSION_CANDIDATES.filter((item) => selectedIds.includes(item.id));
    evaluationActions.importCasesFromTraces(datasetId, picked);
    globalMessage.ok("加入");
    handleClose();
  };

  const columns: TableColumnProps<TraceSessionCandidate>[] = [
    {
      title: "Agent",
      dataIndex: "agentId",
      width: 150,
      render: (agentId: string) => {
        const name = findAgent(agentId)?.name ?? agentId;
        return <TableEllipsisCell tooltip={name}>{name}</TableEllipsisCell>;
      },
    },
    {
      title: "会话主题",
      dataIndex: "topic",
      width: 280,
      render: (topic: string) => <TableEllipsisCell tooltip={topic}>{topic}</TableEllipsisCell>,
    },
    {
      title: "时间",
      dataIndex: "time",
      width: 150,
      render: (time: string) => <span className="tabular-nums">{time}</span>,
    },
    {
      title: "结果",
      dataIndex: "result",
      width: 96,
      render: (result: "success" | "failed") => (
        <ListTableStatusDot
          color={result === "success" ? STATUS_DOT_COLOR.success : STATUS_DOT_COLOR.failed}
          label={result === "success" ? "成功" : "失败"}
        />
      ),
    },
  ];

  return (
    <Modal
      title={datasetName ? `从 Trace 加入用例 · ${datasetName}` : "从 Trace 加入用例"}
      visible={visible}
      onCancel={handleClose}
      style={{ width: 760 }}
      unmountOnExit
      footer={
        <div className="flex items-center justify-between gap-3">
          <span className="text-[12px] text-[color:var(--color-text-3)]">
            已勾选 {selectedIds.length} 条会话，加入后自动提取文件、验收条件和禁止动作
          </span>
          <div className="flex items-center gap-2">
            <Button type="secondary" onClick={handleClose}>
              取消
            </Button>
            <Button
              type="primary"
              disabled={selectedIds.length === 0}
              onClick={handleConfirm}
            >
              加入用例{selectedIds.length > 0 ? `（${selectedIds.length}）` : ""}
            </Button>
          </div>
        </div>
      }
    >
      <div className="min-w-0 overflow-x-auto">
        <Table<TraceSessionCandidate>
          className="service-manage-table service-manage-list-table--row48-flex"
          border={false}
          pagination={false}
          rowKey="id"
          columns={columns}
          data={TRACE_SESSION_CANDIDATES}
          noDataElement={LIST_TABLE_NO_DATA_ELEMENT}
          rowSelection={{
            type: "checkbox",
            selectedRowKeys: selectedIds,
            onChange: (keys) => setSelectedIds(keys.map(String)),
          }}
        />
      </div>
    </Modal>
  );
}
