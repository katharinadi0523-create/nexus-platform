"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button, Link as ArcoLink, Radio } from "@arco-design/web-react";
import { DataTable } from "@/components/agentos/shared/data-table";
import { TableColumnFilterTitle } from "@/components/aiux/components/TableColumnFilterTitle";
import { TableEllipsisCell } from "@/components/aiux/components/TableEllipsisCell";
import { LIST_TABLE_NAME_LINK_CLASSNAME } from "@/components/aiux/patterns/listTableNameLink";
import { globalMessage } from "@/components/aiux/patterns/globalMessage";
import { CURRENT_USER } from "@/lib/agentos/agent-store";
import {
  activeMute,
  ALERT_LEVEL_LABEL,
  ALERT_METRIC_LABEL,
  claimAlerts,
  RULE_TARGET_LABEL,
  useMonitoring,
  type AlertRecord,
} from "@/lib/mock/agentos/monitoring";
import { AlertHandleDot, AlertLevelTag, AlertMetricDot } from "./monitoring-fields";

type View = "open" | "todo" | "mine" | "closed";

const VIEWS: { key: View; label: string; match: (alert: AlertRecord) => boolean }[] = [
  { key: "open", label: "未关闭", match: (alert) => alert.handleState !== "closed" },
  { key: "todo", label: "待认领", match: (alert) => alert.handleState === "todo" },
  { key: "mine", label: "我处理的", match: (alert) => alert.handleState === "doing" && alert.assignee === CURRENT_USER },
  { key: "closed", label: "已关闭", match: (alert) => alert.handleState === "closed" },
];

const toOptions = (labels: Record<string, string>) => Object.entries(labels).map(([value, label]) => ({ value, label }));

export function AlertList() {
  const router = useRouter();
  const { alerts } = useMonitoring();
  const [view, setView] = useState<View>("open");
  const [level, setLevel] = useState<string | null>(null);
  const [metricState, setMetricState] = useState<string | null>(null);
  const [target, setTarget] = useState<string | null>(null);
  const [selected, setSelected] = useState<string[]>([]);

  const rows = useMemo(() => {
    const match = VIEWS.find((item) => item.key === view)?.match ?? (() => true);
    return alerts.filter(
      (alert) =>
        match(alert) &&
        (!level || alert.level === level) &&
        (!metricState || alert.metricState === metricState) &&
        (!target || alert.target === target)
    );
  }, [alerts, view, level, metricState, target]);
  const claimable = rows.filter((alert) => alert.handleState === "todo" && selected.includes(alert.id)).map((alert) => alert.id);

  const claim = (ids: string[]) => {
    claimAlerts(ids);
    setSelected([]);
    globalMessage.ok("认领");
  };

  return (
    <DataTable
      rows={rows}
      rowKey={(alert) => alert.id}
      searchPlaceholder="搜索编号、对象或告警"
      searchText={(alert) => `${alert.id} ${alert.objectName} ${alert.name}`}
      scrollX={1310}
      rowSelection={{
        selectedRowKeys: selected,
        onChange: (keys) => setSelected(keys.map(String)),
        checkboxProps: (alert) => ({ disabled: alert.handleState !== "todo" }),
      }}
      filters={
        <Radio.Group
          type="button"
          className="yb-radio-button-group"
          value={view}
          onChange={(next: View) => {
            setView(next);
            setSelected([]);
          }}
        >
          {VIEWS.map((item) => (
            <Radio key={item.key} value={item.key}>
              {item.label} {alerts.filter(item.match).length}
            </Radio>
          ))}
        </Radio.Group>
      }
      actions={
        <Button type="primary" disabled={claimable.length === 0} onClick={() => claim(claimable)}>
          {claimable.length > 0 ? `批量认领（${claimable.length}）` : "批量认领"}
        </Button>
      }
      columns={[
        {
          title: <TableColumnFilterTitle title="级别" options={toOptions(ALERT_LEVEL_LABEL)} value={level} onChange={setLevel} />,
          width: 90,
          render: (_, alert) => <AlertLevelTag level={alert.level} />,
        },
        {
          title: "告警",
          width: 170,
          render: (_, alert) => (
            <Link href={`/monitoring/alerts/${alert.id}`} className={LIST_TABLE_NAME_LINK_CLASSNAME}>
              {alert.name}
            </Link>
          ),
        },
        {
          title: "对象",
          width: 160,
          render: (_, alert) => <TableEllipsisCell tooltip={alert.objectName}>{alert.objectName}</TableEllipsisCell>,
        },
        {
          title: <TableColumnFilterTitle title="对象类别" options={toOptions(RULE_TARGET_LABEL)} value={target} onChange={setTarget} />,
          width: 170,
          render: (_, alert) => RULE_TARGET_LABEL[alert.target],
        },
        { title: "当前值", width: 90, dataIndex: "value" },
        {
          title: (
            <TableColumnFilterTitle title="指标" options={toOptions(ALERT_METRIC_LABEL)} value={metricState} onChange={setMetricState} />
          ),
          width: 100,
          render: (_, alert) => <AlertMetricDot state={alert.metricState} />,
        },
        { title: "处理", width: 100, render: (_, alert) => <AlertHandleDot state={alert.handleState} /> },
        {
          title: "处理人",
          width: 190,
          render: (_, alert) => {
            const mutedUntil = activeMute(alert);
            return [alert.assignee ?? "—", mutedUntil ? `静默到 ${mutedUntil.slice(11)}` : ""].filter(Boolean).join("，");
          },
        },
        { title: "开始时间", width: 160, dataIndex: "startedAt" },
        { title: "持续", width: 90, dataIndex: "duration" },
        {
          title: "操作",
          width: 110,
          fixed: "right",
          render: (_, alert) => (
            <span className="service-manage-actions inline-flex items-center gap-3">
              {alert.handleState === "todo" ? <ArcoLink onClick={() => claim([alert.id])}>认领</ArcoLink> : null}
              <ArcoLink onClick={() => router.push(`/monitoring/alerts/${alert.id}`)}>详情</ArcoLink>
            </span>
          ),
        },
      ]}
    />
  );
}
