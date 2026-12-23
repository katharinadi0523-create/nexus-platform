"use client";

import { useRouter } from "next/navigation";
import { IconFire, IconLocation, IconStar, IconStarFill } from "@arco-design/web-react/icon";
import { PlazaCard, PlazaCardMeta } from "@/components/agentos/plaza/plaza-card";
import { AgentLogo } from "@/components/agentos/plaza/plaza-logos";
import type { AgentPlazaItem } from "@/components/agentos/plaza/agent-plaza-items";
import { ListTableStatusDot, STATUS_DOT_COLOR } from "@/components/aiux/components/ListTableStatusDot";

export function AgentPlazaCard({ item }: { item: AgentPlazaItem }) {
  const router = useRouter();

  const open = () => {
    if (item.newTab) {
      window.open(item.href, "_blank", "noopener");
      return;
    }
    router.push(item.href);
  };

  return (
    <PlazaCard
      logo={<AgentLogo image={item.image} />}
      name={item.name}
      status={item.offline ? <ListTableStatusDot color={STATUS_DOT_COLOR.stopped} label="离线" /> : undefined}
      publisher={item.publisher}
      updatedAt={item.updatedAt}
      description={item.description}
      tags={item.tags.map((label) => ({ label }))}
      corner={item.badge ? { label: item.badge, tone: item.badge === "NEW" ? "primary" : "warning" } : undefined}
      actionLabel="使用"
      disabledReason={item.offline ? "设备离线" : undefined}
      onOpen={open}
      footer={
        <>
          {item.stats ? (
            <>
              <PlazaCardMeta
                title={item.favorited ? "收藏数，已收藏" : "收藏数"}
                icon={item.favorited ? <IconStarFill className="text-[#f18619]" /> : <IconStar />}
              >
                {item.stats.favorites}
              </PlazaCardMeta>
              <PlazaCardMeta title="使用次数" icon={<IconFire />}>
                {item.stats.uses}
              </PlazaCardMeta>
            </>
          ) : null}
          {item.location ? (
            <PlazaCardMeta title="运行位置" icon={<IconLocation />}>
              {item.location}
            </PlazaCardMeta>
          ) : null}
        </>
      }
    />
  );
}
