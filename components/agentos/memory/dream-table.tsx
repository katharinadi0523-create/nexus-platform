"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button, Link as ArcoLink, type TableColumnProps } from "@arco-design/web-react";
import { DataTable } from "@/components/agentos/shared/data-table";
import { TableColumnFilterTitle } from "@/components/aiux/components/TableColumnFilterTitle";
import { LIST_TABLE_NAME_LINK_CLASSNAME } from "@/components/aiux/patterns/listTableNameLink";
import { formatCompact } from "@/lib/agentos/format";
import { useDreamJobs, type DreamJob, type DreamStatus } from "@/lib/mock/agentos/memory-dreams";
import { useMemoryStores } from "@/lib/mock/agentos/memory-stores";
import { DreamDrawer } from "./dream-drawer";
import { DREAM_LIST_PATH, DREAM_STATUS, dreamInputText, dreamPath, DreamStatusDot, storePath } from "./memory-labels";

const STATUS_OPTIONS = (Object.keys(DREAM_STATUS) as DreamStatus[]).map((value) => ({
  value,
  label: DREAM_STATUS[value].label,
}));

export function DreamTable({
  createRequested,
  requestedStoreId,
}: {
  /** 从别处点“记忆沉淀”进来时，直接打开抽屉 */
  createRequested: boolean;
  requestedStoreId?: string;
}) {
  const router = useRouter();
  const jobs = useDreamJobs();
  const stores = useMemoryStores();
  const [status, setStatus] = useState<string | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const leaving = useRef(false);

  const rows = useMemo(() => jobs.filter((job) => !status || job.status === status), [jobs, status]);

  const closeDrawer = () => {
    setDrawerOpen(false);
    if (createRequested && !leaving.current) router.replace(DREAM_LIST_PATH);
  };

  const columns: TableColumnProps<DreamJob>[] = [
    {
      title: "任务",
      dataIndex: "name",
      width: 200,
      render: (name: string, job) => (
        <Link href={dreamPath(job.id)} className={LIST_TABLE_NAME_LINK_CLASSNAME}>
          {name}
        </Link>
      ),
    },
    {
      title: "目标记忆库",
      dataIndex: "storeId",
      width: 180,
      render: (_: unknown, job) => {
        const store = stores.find((item) => item.id === job.storeId);
        return store ? (
          <ArcoLink onClick={() => router.push(storePath(store.id))}>{store.name}</ArcoLink>
        ) : (
          `${job.storeName}（已删除）`
        );
      },
    },
    {
      title: "整理范围",
      dataIndex: "sessionIds",
      width: 200,
      render: (_: unknown, job) => dreamInputText(job),
    },
    {
      title: <TableColumnFilterTitle title="状态" options={STATUS_OPTIONS} value={status} onChange={setStatus} />,
      dataIndex: "status",
      width: 110,
      render: (_: unknown, job) => <DreamStatusDot status={job.status} />,
    },
    {
      title: "Token",
      dataIndex: "tokens",
      width: 100,
      render: (tokens: number) => <span className="tabular-nums">{formatCompact(tokens)}</span>,
    },
    { title: "创建人", dataIndex: "creator", width: 100 },
    {
      title: "创建时间",
      dataIndex: "createdAt",
      width: 176,
      render: (time: string) => <span className="tabular-nums">{time}</span>,
    },
    {
      title: "操作",
      dataIndex: "id",
      width: 90,
      fixed: "right",
      render: (_: unknown, job) => (
        <span className="service-manage-actions inline-flex items-center gap-3">
          <ArcoLink onClick={() => router.push(dreamPath(job.id))}>
            {job.status === "pending_review" ? "审核" : "查看"}
          </ArcoLink>
        </span>
      ),
    },
  ];

  return (
    <>
      <DataTable<DreamJob>
        rows={rows}
        columns={columns}
        rowKey={(job) => job.id}
        searchPlaceholder="搜索任务或记忆库名称"
        searchText={(job) => `${job.name} ${job.storeName}`}
        scrollX={1156}
        actions={
          <Button type="primary" onClick={() => setDrawerOpen(true)}>
            发起记忆沉淀
          </Button>
        }
      />
      <DreamDrawer
        visible={drawerOpen || createRequested}
        storeId={requestedStoreId}
        onClose={closeDrawer}
        onCreated={(job) => {
          leaving.current = true;
          router.push(dreamPath(job.id));
        }}
      />
    </>
  );
}
