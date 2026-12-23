"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Link as ArcoLink, Select } from "@arco-design/web-react";
import { AuditTable } from "@/components/agentos/audit/audit-table";
import { AgentKindBadge } from "@/components/agentos/shared/agent-fields";
import { DataTable } from "@/components/agentos/shared/data-table";
import { PageHeader } from "@/components/agentos/shared/page-header";
import { ListTableStatusDot, STATUS_DOT_COLOR } from "@/components/aiux/components/ListTableStatusDot";
import { TableColumnFilterTitle } from "@/components/aiux/components/TableColumnFilterTitle";
import { TableEllipsisCell } from "@/components/aiux/components/TableEllipsisCell";
import { LIST_TABLE_NAME_LINK_CLASSNAME } from "@/components/aiux/patterns/listTableNameLink";
import { useAgents } from "@/lib/agentos/agent-store";
import { channelText, scopeText, useAgentReleases, useReleaseState, type AgentRelease } from "@/lib/agentos/release-store";
import { APPROVAL_TYPE_LABEL, RELEASE_CHANNELS, type ReleaseChannel } from "@/lib/mock/agentos/releases";
import { ReleaseDrawer } from "./release-drawer";
import { canPublish, ReleaseStatusDot, releaseStatus, RELEASE_STATUS_META, type ReleaseStatus } from "./release-status";

const TABS = [
  { key: "agents", title: "智能体" },
  { key: "records", title: "发布记录" },
];

const PROGRESS_FILTERS = [
  { value: "canary", label: "灰度中" },
  { value: "pending", label: "审批中" },
];

const STATUS_FILTERS = (Object.keys(RELEASE_STATUS_META) as ReleaseStatus[]).map((value) => ({
  value,
  label: RELEASE_STATUS_META[value].label,
}));

const latestRelease = ({ versions }: AgentRelease) =>
  versions.reduce((latest, item) => (item.releasedAt && item.releasedAt > latest ? item.releasedAt : latest), "");

function Progress({ release }: { release: AgentRelease }) {
  const { canary, pending } = release;
  if (canary) {
    return <ListTableStatusDot color={STATUS_DOT_COLOR.processing} label={`${canary.version} 灰度 ${canary.canaryPercent}%`} />;
  }
  if (pending) {
    return (
      <Link href={`/approvals/${pending.id}`} className="inline-flex max-w-full no-underline hover:opacity-80">
        <ListTableStatusDot color={STATUS_DOT_COLOR.warning} label={`${APPROVAL_TYPE_LABEL[pending.type]}审批中`} />
      </Link>
    );
  }
  return "—";
}

function AgentsTab() {
  const router = useRouter();
  const releases = useAgentReleases(useAgents());
  const [status, setStatus] = useState<ReleaseStatus | null>(null);
  const [progress, setProgress] = useState<string | null>(null);
  const [channel, setChannel] = useState<ReleaseChannel | undefined>();
  const [publishing, setPublishing] = useState<AgentRelease>();

  const rows = useMemo(
    () =>
      releases.filter(
        (item) =>
          (!status || releaseStatus(item) === status) &&
          (!channel || item.target?.channels.includes(channel)) &&
          (!progress || (progress === "canary" ? item.canary : item.pending))
      ),
    [releases, status, channel, progress]
  );

  return (
    <>
      <DataTable<AgentRelease>
        rows={rows}
        rowKey={(item) => item.agent.id}
        searchPlaceholder="搜索智能体或负责人"
        searchText={(item) => `${item.agent.name} ${item.agent.owner}`}
        scrollX={1152}
        filters={
          <Select placeholder="全部渠道" allowClear value={channel} onChange={setChannel} options={RELEASE_CHANNELS.map(({ value, label }) => ({ value, label }))} style={{ width: 144 }} />
        }
        columns={[
          {
            title: "智能体",
            width: 168,
            render: (_, { agent }) => (
              <Link href={`/release-center/${agent.id}`} className={LIST_TABLE_NAME_LINK_CLASSNAME}>
                {agent.name}
              </Link>
            ),
          },
          { title: "类型", width: 160, render: (_, { agent }) => <AgentKindBadge agent={agent} /> },
          {
            title: <TableColumnFilterTitle title="状态" options={STATUS_FILTERS} value={status} onChange={(value) => setStatus(value as ReleaseStatus | null)} />,
            width: 96,
            render: (_, item) => <ReleaseStatusDot release={item} />,
          },
          { title: "线上版本", width: 88, render: (_, item) => item.online?.version ?? "—" },
          {
            title: <TableColumnFilterTitle title="进行中" options={PROGRESS_FILTERS} value={progress} onChange={setProgress} />,
            width: 136,
            render: (_, item) => <Progress release={item} />,
          },
          {
            title: "发布渠道",
            width: 128,
            render: (_, { target }) => (target ? <TableEllipsisCell tooltip={channelText(target)}>{channelText(target)}</TableEllipsisCell> : "—"),
          },
          {
            title: "可用范围",
            width: 112,
            render: (_, { target }) => (target ? <TableEllipsisCell tooltip={scopeText(target)}>{scopeText(target)}</TableEllipsisCell> : "—"),
          },
          { title: "最近上线", width: 160, render: (_, item) => latestRelease(item) || "—" },
          {
            title: "操作",
            width: 104,
            fixed: "right",
            render: (_, item) => (
              <span className="service-manage-actions inline-flex items-center gap-3">
                <ArcoLink disabled={!canPublish(item)} onClick={() => setPublishing(item)}>
                  发布
                </ArcoLink>
                <ArcoLink onClick={() => router.push(`/release-center/${item.agent.id}`)}>查看</ArcoLink>
              </span>
            ),
          },
        ]}
      />
      {publishing ? <ReleaseDrawer key={publishing.agent.id} release={publishing} visible onClose={() => setPublishing(undefined)} /> : null}
    </>
  );
}

function RecordsTab() {
  const { audits } = useReleaseState();
  return <AuditTable records={audits.filter((item) => item.category === "release")} hideCategory />;
}

export function ReleaseCenterPage() {
  const router = useRouter();
  const tab = useSearchParams().get("tab") === "records" ? "records" : "agents";

  return (
    <div className="flex min-h-full min-w-0 flex-col bg-[color:var(--color-bg-2)]">
      <PageHeader title="发布中心" tabs={TABS} activeTab={tab} onTabChange={(key) => router.replace(`/release-center?tab=${key}`)} />
      <div className="p-6">{tab === "agents" ? <AgentsTab /> : <RecordsTab />}</div>
    </div>
  );
}
