"use client";

import { useState } from "react";
import { Modal, Select } from "@arco-design/web-react";
import { useEvaluationState } from "./store";

/** 把一条会话加入评测集。线上抽检和 Trace 页共用。 */
export function AddToDatasetModal({
  session,
  onClose,
  onConfirm,
}: {
  /** 要加入的会话，空就是没打开 */
  session: { title: string; note: string } | null;
  onClose: () => void;
  onConfirm: (datasetId: string) => void;
}) {
  const { datasets } = useEvaluationState();
  const [picked, setPicked] = useState<string>();
  const datasetId = picked ?? datasets[0]?.id;
  const close = () => {
    setPicked(undefined);
    onClose();
  };
  return (
    <Modal
      title="加入评测集"
      visible={Boolean(session)}
      style={{ width: 480 }}
      okText="加入"
      okButtonProps={{ disabled: !datasetId }}
      onOk={() => {
        if (datasetId) onConfirm(datasetId);
        close();
      }}
      onCancel={close}
    >
      {session ? (
        <div className="flex flex-col gap-4">
          <div className="rounded-[6px] bg-[color:var(--color-fill-1)] p-3 text-[14px] leading-[22px]">
            <div className="line-clamp-2 font-semibold break-all text-[color:var(--color-text-1)]">{session.title}</div>
            <div className="mt-1 text-[12px] text-[color:var(--color-text-3)]">{session.note}</div>
          </div>
          <label className="flex flex-col gap-2 text-[14px] leading-[22px] text-[color:var(--color-text-1)]">
            评测集
            <Select value={datasetId} onChange={setPicked} placeholder="请选择评测集">
              {datasets.map((item) => (
                <Select.Option key={item.id} value={item.id}>
                  {item.name}（{item.cases.length} 条）
                </Select.Option>
              ))}
            </Select>
          </label>
        </div>
      ) : null}
    </Modal>
  );
}
