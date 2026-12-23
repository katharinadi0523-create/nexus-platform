"use client";

import { useMemo, useState } from "react";
import { Button } from "@arco-design/web-react";
import { IconTool } from "@arco-design/web-react/icon";
import { ConnectorDetail } from "@/components/agentos/plaza/connector-detail";
import { PlazaCard, PlazaCardMeta, PlazaGrid, type PlazaCardTag } from "@/components/agentos/plaza/plaza-card";
import { ConnectorLogo } from "@/components/agentos/plaza/plaza-logos";
import { PageLevelEmpty } from "@/components/aiux/components/PageLevelEmpty";
import { SearchBox } from "@/components/aiux/components/SearchBox";
import { plazaConnectors, useAddedConnectors, type PlazaConnector } from "@/lib/mock/agentos/plaza";

function ConnectorCard({
  connector,
  added,
  onOpen,
}: {
  connector: PlazaConnector;
  added: boolean;
  onOpen: () => void;
}) {
  const tags: PlazaCardTag[] = [{ label: connector.credential ? "需要凭证" : "无需凭证" }];
  if (added) tags.push({ label: "已添加", tone: "success" });

  return (
    <PlazaCard
      logo={<ConnectorLogo />}
      name={connector.name}
      publisher={connector.publisher}
      updatedAt={connector.publishedAt}
      description={connector.description}
      tags={tags}
      corner={{ label: "MCP", tone: "warning" }}
      footer={
        connector.tools.length > 0 ? (
          <PlazaCardMeta title="工具数量" icon={<IconTool />}>
            {connector.tools.length} 个工具
          </PlazaCardMeta>
        ) : null
      }
      actionLabel="查看"
      onOpen={onOpen}
    />
  );
}

export function ConnectorPlaza() {
  const addedIds = useAddedConnectors();
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState("");
  const selected = plazaConnectors.find((item) => item.id === selectedId);

  const items = useMemo(() => {
    const keyword = query.trim().toLowerCase();
    if (!keyword) return plazaConnectors;
    return plazaConnectors.filter((item) =>
      `${item.name} ${item.description} ${item.publisher}`.toLowerCase().includes(keyword)
    );
  }, [query]);

  if (selected) {
    return <ConnectorDetail connector={selected} onBack={() => setSelectedId("")} />;
  }

  return (
    <div className="pt-3">
      <div className="mb-5 w-[240px] [&_.arco-input]:h-[30px] [&_.arco-input]:py-0">
        <SearchBox
          iconPlacement="right"
          allowClear={false}
          placeholder="搜索连接器名称或发布者"
          value={query}
          onChange={setQuery}
        />
      </div>

      {items.length > 0 ? (
        <PlazaGrid label="连接器列表">
          {items.map((connector) => (
            <ConnectorCard
              key={connector.id}
              connector={connector}
              added={addedIds.includes(connector.id)}
              onOpen={() => setSelectedId(connector.id)}
            />
          ))}
        </PlazaGrid>
      ) : (
        <PageLevelEmpty
          layout="inline"
          title="没有找到连接器"
          description="换个关键词试试"
          actions={<Button onClick={() => setQuery("")}>清空搜索</Button>}
        />
      )}
    </div>
  );
}
