"use client";

import { useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Button, Link as ArcoLink, Modal } from "@arco-design/web-react";
import { IconPlus } from "@arco-design/web-react/icon";
import { DataTable } from "@/components/agentos/shared/data-table";
import { ListTableStatusDot, STATUS_DOT_COLOR } from "@/components/aiux/components/ListTableStatusDot";
import { TableColumnFilterTitle } from "@/components/aiux/components/TableColumnFilterTitle";
import { TableEllipsisCell } from "@/components/aiux/components/TableEllipsisCell";
import { globalMessage } from "@/components/aiux/patterns/globalMessage";
import {
  countHits,
  describeCondition,
  removeRule,
  RULE_TARGET_LABEL,
  saveRule,
  setRuleEnabled,
  useMonitoring,
  type AlertRule,
} from "@/lib/mock/agentos/monitoring";
import { RuleDrawer } from "./rule-drawer";

const TARGET_OPTIONS = Object.entries(RULE_TARGET_LABEL).map(([value, label]) => ({ value, label }));

export function RuleList() {
  const { rules, groups } = useMonitoring();
  const requested = useSearchParams().get("rule");
  const [target, setTarget] = useState<string | null>(null);
  const [editing, setEditing] = useState<AlertRule | undefined>(() => rules.find((rule) => rule.id === requested));
  const [open, setOpen] = useState(Boolean(editing));

  const rows = useMemo(() => rules.filter((rule) => !target || rule.target === target), [rules, target]);

  const openDrawer = (rule?: AlertRule) => {
    setEditing(rule);
    setOpen(true);
  };

  const toggle = (rule: AlertRule) => {
    if (!rule.enabled) {
      setRuleEnabled(rule.id, true);
      globalMessage.ok("启用");
      return;
    }
    Modal.confirm({
      title: `确定要停用「${rule.name}」吗？`,
      content: "停用后不再检查这个条件，已经触发的告警不受影响。",
      okText: "确定",
      cancelText: "取消",
      onOk: () => {
        setRuleEnabled(rule.id, false);
        globalMessage.ok("停用");
      },
    });
  };

  const confirmRemove = (rule: AlertRule) => {
    Modal.confirm({
      title: `确定要删除「${rule.name}」吗？`,
      content: "删除后不可恢复，已经触发的告警会保留。",
      okText: "确定",
      cancelText: "取消",
      onOk: () => {
        removeRule(rule.id);
        globalMessage.ok("删除");
      },
    });
  };

  return (
    <>
      <DataTable
        rows={rows}
        rowKey={(rule) => rule.id}
        searchPlaceholder="搜索规则名称"
        searchText={(rule) => rule.name}
        scrollX={1180}
        actions={
          <Button type="primary" icon={<IconPlus />} onClick={() => openDrawer()}>
            创建规则
          </Button>
        }
        columns={[
          {
            title: "名称",
            width: 180,
            render: (_, rule) => <TableEllipsisCell tooltip={rule.name}>{rule.name}</TableEllipsisCell>,
          },
          { title: "来源", width: 90, render: (_, rule) => (rule.preset ? "平台预置" : "自定义") },
          {
            title: <TableColumnFilterTitle title="监控对象" options={TARGET_OPTIONS} value={target} onChange={setTarget} />,
            width: 160,
            render: (_, rule) => RULE_TARGET_LABEL[rule.target],
          },
          {
            title: "条件",
            width: 270,
            render: (_, rule) => <TableEllipsisCell tooltip={describeCondition(rule)}>{describeCondition(rule)}</TableEllipsisCell>,
          },
          { title: "通知对象", width: 120, render: (_, rule) => groups.find((group) => group.id === rule.groupId)?.name ?? "—" },
          {
            title: "近 7 天触发",
            width: 120,
            render: (_, rule) => (rule.enabled ? `${countHits(rule.metric, rule.warning, rule.critical).total} 次` : "—"),
          },
          {
            title: "状态",
            width: 90,
            render: (_, rule) => (
              <ListTableStatusDot
                color={rule.enabled ? STATUS_DOT_COLOR.running : STATUS_DOT_COLOR.stopped}
                label={rule.enabled ? "已启用" : "已停用"}
              />
            ),
          },
          {
            title: "操作",
            width: 150,
            fixed: "right",
            render: (_, rule) => (
              <span className="service-manage-actions inline-flex items-center gap-3">
                <ArcoLink onClick={() => openDrawer(rule)}>编辑</ArcoLink>
                <ArcoLink onClick={() => toggle(rule)}>{rule.enabled ? "停用" : "启用"}</ArcoLink>
                {rule.preset ? null : (
                  <ArcoLink status="error" onClick={() => confirmRemove(rule)}>
                    删除
                  </ArcoLink>
                )}
              </span>
            ),
          },
        ]}
      />
      <RuleDrawer
        visible={open}
        rule={editing}
        onClose={() => setOpen(false)}
        onSubmit={(input) => {
          saveRule(input, editing?.id);
          globalMessage.ok(editing ? "保存" : "创建");
        }}
      />
    </>
  );
}
