"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Button, Form, Input, Modal, Radio, Select, Timeline } from "@arco-design/web-react";
import { FieldList } from "@/components/agentos/shared/field-list";
import { PageHeader } from "@/components/agentos/shared/page-header";
import { SectionCard } from "@/components/agentos/shared/section-card";
import { TrendChart } from "@/components/agentos/shared/trend-chart";
import { PageLevelEmpty } from "@/components/aiux/components/PageLevelEmpty";
import { FORM_PAGE_ARCO_CLASS, FORM_PAGE_FORM_STYLE } from "@/components/aiux/patterns/formPageLayout";
import { globalMessage } from "@/components/aiux/patterns/globalMessage";
import { CURRENT_USER } from "@/lib/agentos/agent-store";
import {
  activeMute,
  alertSeries,
  claimAlerts,
  closeAlert,
  METRICS,
  muteAlert,
  noteAlert,
  PEOPLE,
  reopenAlert,
  transferAlert,
  unmuteAlert,
  useMonitoring,
  type AlertLogKind,
  type AlertRecord,
} from "@/lib/mock/agentos/monitoring";
import { AlertHandleDot, AlertLevelTag, AlertMetricDot } from "./monitoring-fields";

const LIST_PATH = "/monitoring?tab=alerts";
const LINK_CLASS = "text-[color:rgb(var(--primary-6))]";
const REQUIRED_TEXT = (message: string) => [{ required: true, message }, { match: /\S/, message }];

type DialogKind = "transfer" | "mute" | "close";

/** 转交、静默、关闭都要填一点东西，共用一个弹窗。 */
function AlertDialog({ alert, kind, onClose }: { alert: AlertRecord; kind?: DialogKind; onClose: () => void }) {
  const [form] = Form.useForm();
  const title = kind === "transfer" ? "转交告警" : kind === "mute" ? "静默告警" : "关闭告警";

  const submit = async () => {
    let values: Record<string, string>;
    try {
      values = await form.validate();
    } catch {
      return;
    }
    if (kind === "transfer") {
      transferAlert(alert.id, values.to, values.note?.trim() ?? "");
      globalMessage.ok("转交");
    }
    if (kind === "mute") {
      muteAlert(alert.id, Number(values.hours), values.reason.trim());
      globalMessage.ok("静默");
    }
    if (kind === "close") {
      closeAlert(alert.id, values.cause.trim(), values.action.trim());
      globalMessage.ok("关闭");
    }
    onClose();
  };

  return (
    <Modal
      title={title}
      visible={Boolean(kind)}
      okText="确定"
      cancelText="取消"
      onCancel={onClose}
      onOk={() => void submit()}
      unmountOnExit
    >
      <Form
        form={form}
        layout="vertical"
        className={FORM_PAGE_ARCO_CLASS}
        style={FORM_PAGE_FORM_STYLE}
        requiredSymbol
        initialValues={{ hours: "2" }}
      >
        {kind === "transfer" ? (
          <>
            <Form.Item label="转给谁" field="to" rules={[{ required: true, message: "请选择处理人" }]}>
              <Select placeholder="请选择处理人" showSearch options={PEOPLE.filter((name) => name !== alert.assignee)} />
            </Form.Item>
            <Form.Item label="交接说明" field="note">
              <Input.TextArea placeholder="查到了什么、还差什么" autoSize={{ minRows: 2, maxRows: 5 }} />
            </Form.Item>
          </>
        ) : null}
        {kind === "mute" ? (
          <>
            <Form.Item label="静默多久" field="hours" extra="期间不再发通知，指标照常检查，告警仍留在列表里">
              <Radio.Group>
                <Radio value="0.5">30 分钟</Radio>
                <Radio value="2">2 小时</Radio>
                <Radio value="6">6 小时</Radio>
                <Radio value="24">24 小时</Radio>
              </Radio.Group>
            </Form.Item>
            <Form.Item label="原因" field="reason" rules={REQUIRED_TEXT("请输入原因")}>
              <Input placeholder="例如：批量任务占用，结束后会回落" maxLength={50} />
            </Form.Item>
          </>
        ) : null}
        {kind === "close" ? (
          <>
            <Form.Item label="原因" field="cause" rules={REQUIRED_TEXT("请输入原因")}>
              <Input placeholder="例如：依赖包加载超时" maxLength={100} />
            </Form.Item>
            <Form.Item label="处理措施" field="action" rules={REQUIRED_TEXT("请输入处理措施")}>
              <Input.TextArea placeholder="例如：把智能体换回环境 v6" autoSize={{ minRows: 2, maxRows: 5 }} />
            </Form.Item>
          </>
        ) : null}
      </Form>
    </Modal>
  );
}

const LOG_FILTERS: { value: "all" | AlertLogKind; label: string }[] = [
  { value: "all", label: "全部" },
  { value: "metric", label: "指标" },
  { value: "notify", label: "通知" },
  { value: "person", label: "人工" },
];

function AlertLogCard({ alert }: { alert: AlertRecord }) {
  const [kind, setKind] = useState<"all" | AlertLogKind>("all");
  const [note, setNote] = useState("");
  const logs = alert.logs.filter((item) => kind === "all" || item.kind === kind);

  return (
    <SectionCard title="处理记录">
      <Radio.Group type="button" size="small" className="yb-radio-button-group mb-4" value={kind} onChange={setKind}>
        {LOG_FILTERS.map((item) => (
          <Radio key={item.value} value={item.value}>
            {item.label}
          </Radio>
        ))}
      </Radio.Group>
      {logs.length > 0 ? (
        <Timeline>
          {logs.map((item, index) => (
            <Timeline.Item key={`${item.time}-${index}`} label={item.time}>
              {item.text}
            </Timeline.Item>
          ))}
        </Timeline>
      ) : (
        <p className="text-[14px] text-[color:var(--color-text-3)]">没有这类记录</p>
      )}
      {alert.handleState === "doing" ? (
        <div className="flex gap-2">
          <Input aria-label="备注" placeholder="写下进展，会记在这里" value={note} onChange={setNote} maxLength={200} />
          <Button
            disabled={!note.trim()}
            onClick={() => {
              noteAlert(alert.id, note.trim());
              setNote("");
              globalMessage.ok("添加");
            }}
          >
            添加备注
          </Button>
        </div>
      ) : null}
    </SectionCard>
  );
}

function AlertActions({ alert, onOpen }: { alert: AlertRecord; onOpen: (kind: DialogKind) => void }) {
  const firing = alert.metricState === "firing";

  if (alert.handleState === "closed") {
    return (
      <Button
        onClick={() => {
          reopenAlert(alert.id);
          globalMessage.ok("重新打开");
        }}
      >
        重新打开
      </Button>
    );
  }

  return (
    <>
      {!firing ? null : activeMute(alert) ? (
        <Button
          onClick={() => {
            unmuteAlert(alert.id);
            globalMessage.ok("取消静默");
          }}
        >
          取消静默
        </Button>
      ) : (
        <Button onClick={() => onOpen("mute")}>静默</Button>
      )}
      {alert.handleState === "todo" ? (
        <Button
          type="primary"
          onClick={() => {
            claimAlerts([alert.id]);
            globalMessage.ok("认领");
          }}
        >
          认领
        </Button>
      ) : (
        <>
          <Button onClick={() => onOpen("transfer")}>转交</Button>
          <Button type="primary" disabled={firing} onClick={() => onOpen("close")}>
            关闭告警
          </Button>
        </>
      )}
    </>
  );
}

export function AlertDetailPage({ id }: { id: string }) {
  const { alerts, rules, groups } = useMonitoring();
  const [dialog, setDialog] = useState<DialogKind>();
  const alert = alerts.find((item) => item.id === id);

  const chart = useMemo(() => {
    if (!alert) return undefined;
    const { labels, data } = alertSeries(alert);
    return {
      labels,
      series: [
        { name: METRICS[alert.metric].label, color: "#184ff2", data },
        { name: "告警线", color: "#d92d20", data: labels.map(() => alert.curve.threshold) },
      ],
    };
  }, [alert]);
  const unit = alert ? METRICS[alert.metric].unit : "";
  const formatValue = useMemo(() => (value: number) => (unit === "%" ? `${value}%` : `${value} ${unit}`), [unit]);

  if (!alert || !chart) {
    return (
      <div className="flex h-full flex-col bg-[color:var(--color-bg-2)]">
        <PageHeader title="告警" backHref={LIST_PATH} />
        <PageLevelEmpty description="没有找到这条告警" />
      </div>
    );
  }

  const rule = rules.find((item) => item.id === alert.ruleId);
  const group = groups.find((item) => item.id === rule?.groupId);
  const firing = alert.metricState === "firing";

  return (
    <div className="flex h-full min-h-0 flex-col bg-[color:var(--color-bg-2)]">
      <PageHeader
        title={`${alert.objectName}：${alert.name}`}
        status={
          <span className="inline-flex items-center gap-3">
            <AlertLevelTag level={alert.level} />
            <AlertMetricDot state={alert.metricState} />
            <AlertHandleDot state={alert.handleState} />
          </span>
        }
        backHref={LIST_PATH}
        extra={<AlertActions alert={alert} onOpen={setDialog} />}
      />
      <div className="min-h-0 flex-1 overflow-auto p-6">
        <div className="grid grid-cols-[minmax(0,1fr)_360px] items-start gap-4">
          <div className="flex min-w-0 flex-col gap-4">
            <SectionCard title={firing ? `当前 ${alert.value}，已持续 ${alert.duration}` : `已恢复，持续了 ${alert.duration}`} description={alert.condition}>
              <TrendChart
                labels={chart.labels}
                series={chart.series}
                formatValue={formatValue}
                ariaLabel={`${alert.name}前后 1 小时的${METRICS[alert.metric].label}`}
              />
            </SectionCard>
            <SectionCard title="影响和线索" description={alert.impact}>
              {alert.clues.length > 0 ? (
                <ul className="flex flex-col gap-3">
                  {alert.clues.map((clue) => (
                    <li key={clue.text} className="text-[14px] leading-[22px]">
                      {clue.href ? (
                        <Link href={clue.href} className={LINK_CLASS}>
                          {clue.text}
                        </Link>
                      ) : (
                        clue.text
                      )}
                      <div className="text-[color:var(--color-text-3)]">{clue.note}</div>
                    </li>
                  ))}
                </ul>
              ) : null}
            </SectionCard>
            <SectionCard title="处理结果">
              {alert.handleState === "closed" ? (
                <FieldList
                  columns={1}
                  fields={[
                    { label: "原因", value: alert.cause },
                    { label: "处理措施", value: alert.action },
                  ]}
                />
              ) : (
                <p className="text-[14px] leading-[22px] text-[color:var(--color-text-3)]">
                  {firing
                    ? "指标恢复后才能关闭。关闭时填写原因和处理措施，会留在这里。"
                    : "指标已经恢复，填写原因和处理措施后就可以关闭。"}
                </p>
              )}
            </SectionCard>
          </div>
          <div className="flex min-w-0 flex-col gap-4">
            <SectionCard title="基本信息">
              <FieldList
                columns={1}
                labelWidth={80}
                fields={[
                  { label: "编号", value: alert.id },
                  {
                    label: "对象",
                    value: alert.objectHref ? (
                      <Link href={alert.objectHref} className={LINK_CLASS}>
                        {alert.objectName}
                      </Link>
                    ) : (
                      alert.objectName
                    ),
                  },
                  { label: "处理人", value: alert.assignee ? `${alert.assignee}${alert.assignee === CURRENT_USER ? "（我）" : ""}` : undefined },
                  { label: "开始时间", value: alert.startedAt },
                  { label: "重复触发", value: `${alert.repeats} 次` },
                  { label: "静默", value: activeMute(alert) ? `到 ${activeMute(alert)}` : undefined },
                  {
                    label: "告警规则",
                    value: rule ? (
                      <Link href={`/monitoring?tab=rules&rule=${rule.id}`} className={LINK_CLASS}>
                        {rule.name}
                      </Link>
                    ) : (
                      "规则已删除"
                    ),
                  },
                  { label: "通知对象", value: group?.name },
                ]}
              />
            </SectionCard>
            <AlertLogCard alert={alert} />
          </div>
        </div>
      </div>
      <AlertDialog alert={alert} kind={dialog} onClose={() => setDialog(undefined)} />
    </div>
  );
}
